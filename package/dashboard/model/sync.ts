import { validateDashboard } from './document';
import {
  confirmSave,
  DashboardRevisionConflict,
  matchesRemoteContents,
  persistedDashboard,
  remoteRefresh,
  type DashboardPersistence,
} from './persistence';
import { initialDashboardSnapshot, sameDashboardContents } from './store';
import type { DashboardStore } from './store';
import type { DashboardDocument } from './types';

export type DashboardSyncStatus =
  | { phase: 'idle' | 'loading' | 'dirty' | 'saving' | 'saved' }
  | { phase: 'conflict'; remote?: DashboardDocument }
  | { phase: 'error'; error: unknown };

export interface DashboardSyncOptions {
  /** true uses a 300 ms debounce. A number sets the debounce in milliseconds. */
  autoSave?: boolean | number;
  onStatus?: (status: DashboardSyncStatus) => void;
}

export interface DashboardSync {
  getStatus(): DashboardSyncStatus;
  load(): Promise<DashboardDocument | undefined>;
  save(): Promise<DashboardDocument | undefined>;
  resolveConflict(
    choice: 'local' | 'remote',
  ): Promise<DashboardDocument | undefined>;
  versions(): Promise<readonly DashboardDocument[]>;
  recover(revision: number): Promise<DashboardDocument | undefined>;
  dispose(): void;
}

function readDelay(value: DashboardSyncOptions['autoSave']) {
  if (value === undefined || value === false) {
    return undefined;
  }
  if (value === true) {
    return 300;
  }
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError('Expected a non-negative autosave delay');
  }
  return value;
}

function readState(store: DashboardStore, persistence: DashboardPersistence) {
  const opening = initialDashboardSnapshot(store);
  const { id } = opening;
  const abort = new AbortController();
  const signal = abort.signal;
  let baseline: DashboardDocument | undefined;
  let loaded = false;
  return {
    id,
    opening,
    signal,
    abort: () => abort.abort(),
    read() {
      const current = store.getSnapshot();
      if (current.id !== id) {
        throw new RangeError(
          'Recreate the persistence connection after switching dashboards',
        );
      }
      return current;
    },
    baseline: () => baseline,
    loaded: () => loaded,
    async fetch() {
      const remote = await persistence.load(id, signal);
      signal.throwIfAborted();
      return remote === undefined
        ? undefined
        : validateDashboard(persistedDashboard(remote, id), store.registry);
    },
    accept(remote?: DashboardDocument) {
      baseline = remote;
      loaded = true;
    },
    async write(document: DashboardDocument) {
      const expectedRevision = baseline?.revision ?? null;
      const response = await persistence.save(document, {
        expectedRevision,
        signal,
      });
      signal.throwIfAborted();
      const saved = validateDashboard(
        confirmSave(response, id, expectedRevision),
        store.registry,
      );
      if (!sameDashboardContents(saved, document)) {
        throw new RangeError(
          'Persistence changed dashboard contents during save',
        );
      }
      return saved;
    },
  };
}

/** Serialize writes, surface conflicts and keep edits made during an in-flight save. */
// The write queue, remote events and conflict actions share one state machine.
// eslint-disable-next-line max-lines-per-function
export function createDashboardSync(
  store: DashboardStore,
  persistence: DashboardPersistence,
  { autoSave, onStatus }: DashboardSyncOptions = {},
): DashboardSync {
  const delay = readDelay(autoSave);
  const state = readState(store, persistence);
  const { signal, id } = state;
  let busy: Promise<DashboardDocument | undefined> | undefined;
  let status: DashboardSyncStatus = { phase: 'idle' };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let refreshPending = false;
  let updating = false;

  function setStatus(next: DashboardSyncStatus) {
    if (!signal.aborted) {
      status = next;
      onStatus?.(next);
    }
  }

  function apply(remote?: DashboardDocument, saved = false) {
    if (!remote) {
      state.accept();
      return;
    }
    updating = true;
    try {
      const current = state.read();
      if (saved) {
        store.acknowledge(remote.revision, { recreated: !state.baseline() });
      } else if (
        sameDashboardContents(current, remote) &&
        current.revision <= remote.revision
      ) {
        store.acknowledge(remote.revision);
      } else {
        store.reset(remote);
      }
      state.accept(remote);
    } finally {
      updating = false;
    }
  }

  function dirty() {
    const baseline = state.baseline() ?? state.opening;
    return !sameDashboardContents(state.read(), baseline);
  }

  function scheduleSave() {
    if (delay === undefined || signal.aborted || status.phase === 'conflict') {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      void save();
    }, delay);
  }

  function finish() {
    busy = undefined;
    if (signal.aborted) {
      return;
    }
    if (refreshPending) {
      refreshPending = false;
      void refresh();
    }
  }

  function run(operation: () => Promise<DashboardDocument | undefined>) {
    if (signal.aborted) {
      return Promise.resolve(undefined);
    }
    busy = Promise.resolve()
      .then(operation)
      .catch((error: unknown) => {
        setStatus({ phase: 'error', error });
        return undefined;
      })
      .finally(finish);
    return busy;
  }

  async function refreshRemote() {
    const remote = await state.fetch();
    const baseline = state.baseline();
    const local = state.read();
    const unknownBaseline =
      !state.loaded() && (local.revision > 0 || (!!remote && store.canUndo()));
    const disposition = remoteRefresh(
      remote,
      baseline,
      local,
      dirty(),
      unknownBaseline,
    );
    if (disposition === 'stale') {
      setStatus({ phase: dirty() ? 'dirty' : 'saved' });
      return baseline;
    }
    if (disposition === 'conflict') {
      setStatus({ phase: 'conflict', remote });
      return undefined;
    }
    if (disposition === 'accept' || !state.loaded()) {
      apply(remote);
    }
    const settled = remote ? 'saved' : 'idle';
    setStatus({ phase: dirty() ? 'dirty' : settled });
    return remote;
  }

  function refresh() {
    if (busy) {
      refreshPending = true;
      return busy;
    }
    return run(refreshRemote);
  }

  async function prepareSave() {
    const remote = await state.fetch();
    const local = state.read();
    if (!remote && local.revision === 0) {
      state.accept();
      return true;
    }
    const matchesVersion =
      local.revision > 0 && remote?.revision === local.revision;
    const matchesContent = matchesRemoteContents(remote, local);
    if (!matchesVersion && !matchesContent) {
      setStatus({ phase: 'conflict', remote });
      return false;
    }
    if (matchesContent) {
      apply(remote);
    } else {
      state.accept(remote);
    }
    return true;
  }

  async function startSave() {
    if (!state.loaded() && !(await prepareSave())) {
      return undefined;
    }
    if (status.phase === 'conflict') {
      return undefined;
    }
    const document = state.read();
    const persisted = state.baseline();
    if (persisted && sameDashboardContents(persisted, document)) {
      setStatus({ phase: 'saved' });
      return persisted;
    }
    setStatus({ phase: 'saving' });
    try {
      const saved = await state.write(document);
      apply(saved, true);
      const pending = dirty();
      setStatus({ phase: pending ? 'dirty' : 'saved' });
      if (pending) {
        scheduleSave();
      }
      return saved;
    } catch (error) {
      if (!(error instanceof DashboardRevisionConflict)) {
        throw error;
      }
      setStatus({ phase: 'conflict', remote: await state.fetch() });
      return undefined;
    }
  }

  function save(): Promise<DashboardDocument | undefined> {
    clearTimeout(timer);
    if (busy) {
      return busy.then((saved) => {
        if (saved && state.baseline() && !dirty()) {
          return saved;
        }
        return save();
      });
    }
    if (status.phase === 'conflict') {
      return Promise.resolve(undefined);
    }
    return run(startSave);
  }

  async function load() {
    if (busy) {
      await busy;
    }
    setStatus({ phase: 'loading' });
    return refresh();
  }

  async function resolveConflict(choice: 'local' | 'remote') {
    if (status.phase !== 'conflict' || signal.aborted) {
      return undefined;
    }
    const { remote } = status;
    if (choice === 'remote') {
      if (!remote) {
        return undefined;
      }
      apply(remote);
      setStatus({ phase: 'saved' });
      return remote;
    }
    state.accept(remote);
    setStatus({ phase: 'dirty' });
    return save();
  }

  async function versions() {
    signal.throwIfAborted();
    const entries = (await persistence.versions?.(id, signal)) ?? [];
    signal.throwIfAborted();
    return entries.map((entry) =>
      validateDashboard(persistedDashboard(entry, id), store.registry),
    );
  }

  const unsubscribe = store.subscribe((document) => {
    if (
      updating ||
      signal.aborted ||
      document.id !== id ||
      status.phase === 'conflict'
    ) {
      return;
    }
    if (dirty()) {
      setStatus({ phase: 'dirty' });
      scheduleSave();
    } else if (status.phase === 'dirty' && !busy) {
      clearTimeout(timer);
      setStatus({ phase: state.baseline() ? 'saved' : 'idle' });
    }
  });
  const unlisten = persistence.subscribe?.(id, () => {
    void refresh();
  });

  return {
    getStatus: () => status,
    load,
    save,
    resolveConflict,
    versions,
    async recover(revision) {
      const document = (await versions()).find(
        (entry) => entry.revision === revision,
      );
      return document && store.restore(document);
    },
    dispose() {
      state.abort();
      clearTimeout(timer);
      unsubscribe();
      unlisten?.();
    },
  };
}
