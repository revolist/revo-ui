import {
  confirmSave,
  DashboardRevisionConflict,
  nextRevision,
  persistedDashboard,
  type DashboardPersistence,
  type DashboardSaveOptions,
} from './persistence';
import type { DashboardDocument } from './types';

type DashboardStorage = Pick<Storage, 'getItem' | 'setItem'>;
type Listener = (document?: DashboardDocument) => void;

interface LocalOptions {
  prefix?: string;
  historyLimit?: number;
  /** Override the Web Lock implementation for isolated runtimes and tests. */
  withLock?: <T>(
    key: string,
    operation: () => T,
    signal?: AbortSignal,
  ) => Promise<T>;
}

const channels = new WeakMap<DashboardStorage, Map<string, Set<Listener>>>();

function keyFor(prefix: string, id: string) {
  return `${prefix}:${encodeURIComponent(id)}`;
}

function read(storage: DashboardStorage, key: string, id: string) {
  const raw = storage.getItem(key);
  if (raw === null) {
    return [];
  }
  const entries: unknown = JSON.parse(raw);
  if (!Array.isArray(entries) || !entries.length) {
    throw new TypeError('Invalid stored dashboard versions');
  }
  return entries.map((entry) => persistedDashboard(entry, id));
}

function listenersFor(storage: DashboardStorage, key: string) {
  let stream = channels.get(storage);
  if (!stream) {
    stream = new Map();
    channels.set(storage, stream);
  }
  let listeners = stream.get(key);
  if (!listeners) {
    listeners = new Set<Listener>();
    stream.set(key, listeners);
  }
  return listeners;
}

function notify(
  storage: DashboardStorage,
  key: string,
  document: DashboardDocument,
) {
  const listeners = channels.get(storage)?.get(key);
  for (const listener of listeners ?? []) {
    listener(document);
  }
}

function listen(storage: DashboardStorage, key: string, listener: Listener) {
  const listeners = listenersFor(storage, key);
  listeners.add(listener);
  function storageChanged(event: StorageEvent) {
    if (
      (event.key === key || event.key === null) &&
      event.storageArea === storage
    ) {
      listener();
    }
  }
  globalThis.addEventListener?.('storage', storageChanged);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      channels.get(storage)?.delete(key);
    }
    globalThis.removeEventListener?.('storage', storageChanged);
  };
}

function withBrowserLock<T>(
  key: string,
  operation: () => T,
  signal?: AbortSignal,
) {
  const locks = globalThis.navigator?.locks;
  return locks
    ? locks.request(key, { signal }, () => Promise.resolve(operation()))
    : Promise.resolve(operation());
}

/** Keeps a bounded version history in a single storage write per save. */
export function createLocalDashboardPersistence(
  storage: DashboardStorage,
  {
    prefix = 'revo-dashboard',
    historyLimit = 20,
    withLock = withBrowserLock,
  }: LocalOptions = {},
): DashboardPersistence {
  if (!Number.isSafeInteger(historyLimit) || historyLimit < 1) {
    throw new RangeError('Expected a positive dashboard version history limit');
  }

  function store(document: DashboardDocument, options: DashboardSaveOptions) {
    const { id } = document;
    const { expectedRevision, signal } = options;
    const key = keyFor(prefix, id);
    return withLock(
      key,
      () => {
        signal?.throwIfAborted();
        const versions = read(storage, key, id);
        if ((versions[0]?.revision ?? null) !== expectedRevision) {
          throw new DashboardRevisionConflict(id);
        }
        const saved = confirmSave(
          { ...document, revision: nextRevision(expectedRevision) },
          id,
          expectedRevision,
        );
        storage.setItem(
          key,
          JSON.stringify([saved, ...versions].slice(0, historyLimit)),
        );
        return saved;
      },
      signal,
    ).then((saved) => {
      notify(storage, key, saved);
      return saved;
    });
  }

  async function versions(id: string, signal?: AbortSignal) {
    signal?.throwIfAborted();
    return read(storage, keyFor(prefix, id), id);
  }

  return {
    load: async (id, signal) => (await versions(id, signal))[0],
    save: async (document, options) => store(document, options),
    versions,
    subscribe: (id, listener) => listen(storage, keyFor(prefix, id), listener),
  };
}
