import { describe, expect, it, vi } from 'vitest';
import {
  createDashboard,
  createDashboardSync,
  createLocalDashboardPersistence,
  createRestDashboardPersistence,
  createSupabaseDashboardPersistence,
  DashboardRevisionConflict,
  type DashboardDocument,
  type DashboardPersistence,
} from './index';

function blank(): DashboardDocument {
  return {
    schemaVersion: 1,
    id: 'report',
    revision: 0,
    settings: {},
    widgets: [],
  };
}

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

describe('dashboard persistence', () => {
  it('checks revision before saving, retains bounded history and announces saves', async () => {
    const storage = memoryStorage();
    const first = createLocalDashboardPersistence(storage, { historyLimit: 2 });
    const second = createLocalDashboardPersistence(storage, {
      historyLimit: 2,
    });
    const listener = vi.fn();
    const unsubscribe = second.subscribe!('report', listener);
    const initial = await first.save(blank(), { expectedRevision: null });
    await expect(
      second.save(blank(), { expectedRevision: null }),
    ).rejects.toBeInstanceOf(DashboardRevisionConflict);
    expect(listener).toHaveBeenCalledExactlyOnceWith(initial);
    const next = await second.save(initial, { expectedRevision: 1 });
    unsubscribe();
    await first.save(next, { expectedRevision: 2 });
    await expect(first.versions!('report')).resolves.toMatchObject([
      { revision: 3 },
      { revision: 2 },
    ]);
    await expect(first.load('does-not-exist')).resolves.toBeUndefined();
  });

  it('uses REST create and update preconditions and surfaces conditional write failures', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ ...blank(), revision: 1 }))
      .mockResolvedValueOnce(new Response(null, { status: 412 }));
    const rest = createRestDashboardPersistence('/dashboards', {
      fetch: request,
    });
    const saved = await rest.save(blank(), { expectedRevision: null });
    expect(request.mock.calls[0][1].headers.get('If-None-Match')).toBe('*');
    await expect(
      rest.save(saved, { expectedRevision: 1 }),
    ).rejects.toBeInstanceOf(DashboardRevisionConflict);
    expect(request.mock.calls[1][1].headers.get('If-Match')).toBe('"1"');
  });

  it('uses a Supabase revision filter and treats zero affected rows as a conflict', async () => {
    const request = vi.fn().mockResolvedValueOnce(Response.json([]));
    const adapter = createSupabaseDashboardPersistence({
      url: 'https://example.test',
      fetch: request,
    });
    await expect(
      adapter.save(blank(), { expectedRevision: 4 }),
    ).rejects.toBeInstanceOf(DashboardRevisionConflict);
    const [url, options] = request.mock.calls[0];
    const query = new URL(url).searchParams;
    expect(query.get('id')).toBe('eq."report"');
    expect(query.get('revision')).toBe('eq.4');
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body)).toMatchObject({
      id: 'report',
      revision: 5,
      document: { revision: 5 },
    });
  });

  it('keeps newer edits while an earlier save is in flight and restores versions as edits', async () => {
    const local = createLocalDashboardPersistence(memoryStorage());
    let release!: () => void;
    let started!: () => void;
    const writing = new Promise<void>((resolve) => {
      started = resolve;
    });
    const pause = new Promise<void>((resolve) => {
      release = resolve;
    });
    const delayed: DashboardPersistence = {
      ...local,
      async save(document, options) {
        started();
        await pause;
        return local.save(document, options);
      },
    };
    const dashboard = createDashboard(blank());
    const sync = createDashboardSync(dashboard, delayed);
    const saving = sync.save();
    await writing;
    dashboard.dispatch({ action: 'settings', settings: { columns: 6 } });
    release();
    expect(await saving).toMatchObject({ revision: 1, settings: {} });
    expect(dashboard.getSnapshot()).toMatchObject({
      revision: 1,
      settings: { columns: 6 },
    });
    expect(await sync.save()).toMatchObject({
      revision: 2,
      settings: { columns: 6 },
    });
    expect(await sync.recover(1)).toMatchObject({ revision: 2, settings: {} });
    expect(dashboard.undo()).toMatchObject({
      revision: 2,
      settings: { columns: 6 },
    });
    sync.dispose();
  });

  it('retains the unsaved draft on a concurrent remote write and only overwrites after explicit resolution', async () => {
    const persistence = createLocalDashboardPersistence(memoryStorage());
    const first = createDashboard(blank());
    const second = createDashboard(blank());
    const a = createDashboardSync(first, persistence);
    const b = createDashboardSync(second, persistence);
    await a.save();
    await b.load();
    second.dispatch({ action: 'settings', settings: { collision: 'swap' } });
    first.dispatch({ action: 'settings', settings: { collision: 'push' } });
    await a.save();
    await b.save();
    expect(b.getStatus()).toMatchObject({
      phase: 'conflict',
      remote: { revision: 2 },
    });
    expect(second.getSnapshot().settings.collision).toBe('swap');
    await expect(b.resolveConflict('local')).resolves.toMatchObject({
      revision: 3,
      settings: { collision: 'swap' },
    });
    a.dispose();
    b.dispose();
  });
});

it('ignores a save acknowledgment after switching the store to another dashboard', async () => {
  const local = createLocalDashboardPersistence(memoryStorage());
  let release!: () => void;
  let started!: () => void;
  const writing = new Promise<void>((resolve) => {
    started = resolve;
  });
  const pause = new Promise<void>((resolve) => {
    release = resolve;
  });
  const store = createDashboard(blank());
  const sync = createDashboardSync(store, {
    ...local,
    async save(document, options) {
      started();
      await pause;
      return local.save(document, options);
    },
  });
  const saving = sync.save();
  await writing;
  store.reset({ ...blank(), id: 'next' });
  release();
  await saving;
  expect(store.getSnapshot()).toMatchObject({ id: 'next', revision: 0 });
  sync.dispose();
});

it('saves an existing revision with local edits before load and clears dirty status on undo', async () => {
  const local = createLocalDashboardPersistence(memoryStorage());
  const original = await local.save(
    { ...blank(), settings: { columns: 12 } },
    { expectedRevision: null },
  );
  const store = createDashboard({ ...original, settings: { columns: 6 } });
  const sync = createDashboardSync(store, local);
  await expect(sync.save()).resolves.toMatchObject({
    revision: 2,
    settings: { columns: 6 },
  });
  store.dispatch({ action: 'settings', settings: { columns: 4 } });
  expect(sync.getStatus().phase).toBe('dirty');
  store.undo();
  expect(sync.getStatus().phase).toBe('saved');
  sync.dispose();
});

it('preserves local edits and surfaces a conflict when the first save lacks the remote revision', async () => {
  const local = createLocalDashboardPersistence(memoryStorage());
  const original = await local.save(
    { ...blank(), settings: { columns: 12 } },
    { expectedRevision: null },
  );
  const store = createDashboard({ ...blank(), settings: { columns: 6 } });
  const sync = createDashboardSync(store, local);
  await expect(sync.save()).resolves.toBeUndefined();
  expect(store.getSnapshot().settings).toEqual({ columns: 6 });
  expect(sync.getStatus()).toEqual({ phase: 'conflict', remote: original });
  sync.dispose();
});

it('protects edits made before connecting to an existing revision', async () => {
  const local = createLocalDashboardPersistence(memoryStorage());
  const original = await local.save(blank(), { expectedRevision: null });
  const store = createDashboard(original);
  store.dispatch({ action: 'settings', settings: { columns: 6 } });
  const sync = createDashboardSync(store, local);
  await expect(sync.load()).resolves.toBeUndefined();
  expect(sync.getStatus()).toEqual({ phase: 'conflict', remote: original });
  expect(store.getSnapshot().settings).toEqual({ columns: 6 });
  expect(store.canUndo()).toBe(true);
  await expect(sync.resolveConflict('local')).resolves.toMatchObject({
    revision: 2,
    settings: { columns: 6 },
  });
  sync.dispose();
});

it('settles a stale reload with the previous baseline and local draft', async () => {
  const current = { ...blank(), revision: 3 };
  const load = vi
    .fn()
    .mockResolvedValueOnce(current)
    .mockResolvedValue({
      ...blank(),
      revision: 2,
    });
  const store = createDashboard(blank());
  const sync = createDashboardSync(store, { load, save: vi.fn() });
  await sync.load();
  await expect(sync.load()).resolves.toEqual(current);
  expect(sync.getStatus().phase).toBe('saved');
  store.dispatch({ action: 'settings', settings: { columns: 6 } });
  await expect(sync.load()).resolves.toEqual(current);
  expect(sync.getStatus().phase).toBe('dirty');
  expect(store.getSnapshot().settings).toEqual({ columns: 6 });
  sync.dispose();
});

it('acknowledges a recreated document without clearing edits or their history', async () => {
  const storage = memoryStorage();
  const local = createLocalDashboardPersistence(storage, { prefix: 'test' });
  await local.save(blank(), { expectedRevision: null });
  await local.save(blank(), { expectedRevision: 1 });
  const store = createDashboard(blank());
  const sync = createDashboardSync(store, local);
  await expect(sync.load()).resolves.toMatchObject({ revision: 2 });
  storage.removeItem('test:report');
  await expect(sync.load()).resolves.toBeUndefined();
  store.dispatch({ action: 'settings', settings: { columns: 6 } });
  await expect(sync.save()).resolves.toMatchObject({
    revision: 1,
    settings: { columns: 6 },
  });
  expect(sync.getStatus().phase).toBe('saved');
  expect(store.undo()).toMatchObject({ revision: 1, settings: {} });
  sync.dispose();
});

it.each(['.', '..'])(
  'rejects REST dot segments before making requests for %s',
  async (id) => {
    const fetch = vi.fn();
    const rest = createRestDashboardPersistence('/dashboards', { fetch });
    await expect(rest.load(id)).rejects.toThrow(RangeError);
    await expect(
      rest.save({ ...blank(), id }, { expectedRevision: null }),
    ).rejects.toThrow(RangeError);
    await expect(rest.versions!(id)).rejects.toThrow(RangeError);
    expect(fetch).not.toHaveBeenCalled();
  },
);

it.each([0, 50])(
  'protects revision-zero edits made before connecting when a remote exists (history limit %i)',
  async (historyLimit) => {
    const local = createLocalDashboardPersistence(memoryStorage());
    const remote = await local.save(blank(), { expectedRevision: null });
    const store = createDashboard(blank(), undefined, { historyLimit });
    store.dispatch({ action: 'settings', settings: { columns: 6 } });
    const sync = createDashboardSync(store, local);
    try {
      await expect(sync.load()).resolves.toBeUndefined();
      expect(sync.getStatus()).toEqual({ phase: 'conflict', remote });
      expect(store.getSnapshot().settings).toEqual({ columns: 6 });
      expect(store.canUndo()).toBe(historyLimit > 0);
    } finally {
      sync.dispose();
    }
  },
);

it('reports an existing revision-zero draft as dirty even when there is no remote', async () => {
  const local = createLocalDashboardPersistence(memoryStorage());
  const store = createDashboard(blank(), undefined, { historyLimit: 0 });
  store.dispatch({ action: 'settings', settings: { columns: 6 } });
  const sync = createDashboardSync(store, local);
  try {
    await sync.load();
    expect(sync.getStatus()).toEqual({ phase: 'dirty' });
    expect(store.getSnapshot().settings).toEqual({ columns: 6 });
    await expect(sync.save()).resolves.toMatchObject({
      revision: 1,
      settings: { columns: 6 },
    });
    expect(sync.getStatus()).toEqual({ phase: 'saved' });
  } finally {
    sync.dispose();
  }
});
