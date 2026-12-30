import { applyDashboardCommands } from './commands';
import { validateDashboard } from './document';
import { integer } from './json';
import type {
  DashboardAdd,
  DashboardCommand,
  DashboardDocument,
  DashboardRegistry,
} from './types';

export interface DashboardStoreOptions {
  historyLimit?: number;
}

export interface DashboardStore {
  readonly registry?: DashboardRegistry;
  getSnapshot(): DashboardDocument;
  subscribe(listener: (document: DashboardDocument) => void): () => void;
  dispatch(command: DashboardCommand): DashboardDocument;
  transaction(commands: readonly DashboardCommand[]): DashboardDocument;
  reset(document: DashboardDocument): DashboardDocument;
  /** Restore another version of this document in one undoable step. */
  restore(document: DashboardDocument): DashboardDocument;
  /** Accept a persisted revision while retaining local contents and history.
   * Use recreated only after a successful create of a previously removed document.
   */
  acknowledge(
    revision: number,
    options?: { recreated?: boolean },
  ): DashboardDocument;
  canUndo(): boolean;
  canRedo(): boolean;
  undo(): DashboardDocument;
  redo(): DashboardDocument;
  canPlace(command: DashboardAdd): boolean;
  canReplace(id: string, type: string, resize?: boolean): boolean;
}

function equivalent(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return (
    aKeys.length === bKeys.length &&
    aKeys.every(
      (key) =>
        Object.hasOwn(b, key) &&
        equivalent(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
    )
  );
}

export function sameDashboardContents(
  a: DashboardDocument,
  b: DashboardDocument,
) {
  const { revision: _a, ...left } = a;
  const { revision: _b, ...right } = b;
  return equivalent(left, right);
}

function atRevision(document: DashboardDocument, revision: number) {
  return Object.freeze({ ...document, revision });
}

const initialSnapshots = new WeakMap<DashboardStore, DashboardDocument>();

/** Internal sync baseline for edits made before a connection is opened. */
export function initialDashboardSnapshot(store: DashboardStore) {
  const current = store.getSnapshot();
  return current.revision === 0
    ? (initialSnapshots.get(store) ?? current)
    : current;
}

export function createDashboard(
  input: DashboardDocument,
  registry?: DashboardRegistry,
  options?: DashboardStoreOptions,
): DashboardStore {
  return createDashboardStore(input, registry, options);
}

// Store commands share the same history and publication boundary.
// eslint-disable-next-line max-lines-per-function
export function createDashboardStore(
  input: DashboardDocument,
  registry?: DashboardRegistry,
  { historyLimit = 50 }: DashboardStoreOptions = {},
  commit?: (document: DashboardDocument) => void,
): DashboardStore {
  if (!integer(historyLimit)) {
    throw new RangeError('Expected a non-negative dashboard history limit');
  }
  let current = validateDashboard(input, registry);
  const past: DashboardDocument[] = [];
  const future: DashboardDocument[] = [];
  const listeners = new Set<(document: DashboardDocument) => void>();

  function publish(next: DashboardDocument) {
    current = next;
    for (const listener of [...listeners]) {
      listener(next);
    }
    return next;
  }

  function record(next: DashboardDocument) {
    if (sameDashboardContents(next, current)) {
      return current;
    }
    commit?.(next);
    if (historyLimit) {
      past.push(current);
      if (past.length > historyLimit) {
        past.shift();
      }
    }
    future.length = 0;
    return publish(next);
  }

  function transaction(commands: readonly DashboardCommand[]) {
    return record(applyDashboardCommands(current, commands, registry));
  }

  function supports(command: DashboardCommand) {
    try {
      applyDashboardCommands(current, [command], registry);
      return true;
    } catch {
      return false;
    }
  }

  const store: DashboardStore = {
    registry,
    getSnapshot: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch: (command) => transaction([command]),
    transaction,
    reset(document) {
      const next = validateDashboard(document, registry);
      past.length = 0;
      future.length = 0;
      if (next.revision === 0) {
        initialSnapshots.set(store, next);
      } else {
        initialSnapshots.delete(store);
      }
      return publish(next);
    },
    restore(document) {
      const next = validateDashboard(document, registry);
      if (next.id !== current.id) {
        throw new RangeError('Cannot restore a different dashboard');
      }
      return record(atRevision(next, current.revision));
    },
    acknowledge(revision, { recreated = false } = {}) {
      if (!integer(revision, recreated ? 0 : current.revision)) {
        throw new RangeError('Dashboard revision cannot go backwards');
      }
      if (revision > 0) {
        initialSnapshots.delete(store);
      }
      return revision === current.revision
        ? current
        : publish(atRevision(current, revision));
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    undo() {
      const entry = past.at(-1);
      if (!entry) {
        return current;
      }
      const next = atRevision(entry, current.revision);
      commit?.(next);
      past.pop();
      future.push(current);
      return publish(next);
    },
    redo() {
      const entry = future.at(-1);
      if (!entry) {
        return current;
      }
      const next = atRevision(entry, current.revision);
      commit?.(next);
      future.pop();
      past.push(current);
      return publish(next);
    },
    canPlace: supports,
    canReplace(id, type, resize) {
      return supports({ action: 'replace', id, type, resize });
    },
  };
  if (current.revision === 0) {
    initialSnapshots.set(store, current);
  }
  return store;
}
