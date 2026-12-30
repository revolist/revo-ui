import { describe, expect, it, vi } from 'vitest';
import { createDashboardStore } from './store';
import {
  createDashboard,
  createDashboardRegistry,
  dashboardWidgetFilters,
  dashboardWidgets,
  generateDashboard,
  instantiateDashboardTemplate,
  parseDashboard,
  serializeDashboard,
  transferDashboardWidget,
  validateDashboard,
  type DashboardDocument,
} from './index';

const registry = createDashboardRegistry([
  {
    type: 'table',
    title: 'Table',
    defaultSize: { width: 3, height: 2 },
    defaultConfig: { title: 'Orders' },
  },
  {
    type: 'chart',
    title: 'Chart',
    defaultSize: { width: 4, height: 2 },
    minSize: { width: 4, height: 1 },
    defaultConfig: { title: 'Sales' },
    validateConfig: ({ title }) => typeof title === 'string',
    migrateConfig: ({ config }) => ({ config: { title: config.title } }),
  },
]);

function blank(id = 'dashboard'): DashboardDocument {
  return {
    schemaVersion: 1,
    id,
    revision: 0,
    settings: { columns: 12 },
    widgets: [],
  };
}

describe('dashboard documents and commands', () => {
  it('changes type in one undoable transaction, retaining identity, origin, custom settings and binding', () => {
    const store = createDashboard(blank(), registry);
    const listener = vi.fn();
    store.subscribe(listener);
    store.transaction([
      {
        action: 'add',
        id: 'target',
        type: 'table',
        position: { x: 1, y: 1 },
        dataBinding: { source: 'orders' },
      },
      { action: 'configure', id: 'target', config: { title: 'Europe' } },
    ]);
    const before = store.getSnapshot();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.canReplace('target', 'chart')).toBe(false);
    expect(store.canReplace('target', 'chart', true)).toBe(true);
    store.dispatch({
      action: 'replace',
      id: 'target',
      type: 'chart',
      resize: true,
    });
    expect(store.getSnapshot().widgets[0]).toMatchObject({
      id: 'target',
      type: 'chart',
      x: 1,
      y: 1,
      width: 4,
      height: 2,
      config: { title: 'Europe' },
      dataBinding: { source: 'orders' },
    });
    expect(store.undo()).toEqual(before);
    expect(store.redo().widgets[0].type).toBe('chart');
    store.acknowledge(8);
    expect(store.undo().revision).toBe(8);
    expect(store.redo().revision).toBe(8);
  });

  it('keeps state, subscribers and history unchanged on a failed transaction', () => {
    const store = createDashboard(blank(), registry);
    const listener = vi.fn();
    store.subscribe(listener);
    expect(() =>
      store.transaction([
        { action: 'add', id: 'a', type: 'table' },
        { action: 'add', id: 'b', type: 'table', position: { x: 1, y: 0 } },
      ]),
    ).toThrow('geometry');
    expect(store.getSnapshot().widgets).toEqual([]);
    expect(store.canUndo()).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('commits palette geometry and displaced neighbors atomically', () => {
    const store = createDashboard(blank(), registry);
    const before = store.dispatch({
      action: 'add',
      id: 'after',
      type: 'table',
    });
    store.dispatch({
      action: 'layout',
      add: { action: 'add', id: 'first', type: 'table' },
      layout: [
        { id: 'first', x: 0, y: 0, width: 3, height: 2 },
        { id: 'after', x: 0, y: 2, width: 3, height: 2 },
      ],
    });
    expect(store.getSnapshot().widgets).toMatchObject([
      { id: 'after', y: 2 },
      { id: 'first', y: 0 },
    ]);
    expect(store.undo()).toEqual(before);
  });

  it('blocks invalid visual replacement and group motion without moving other widgets', () => {
    const store = createDashboard(blank(), registry);
    store.transaction([
      { action: 'add', id: 'a', type: 'table' },
      { action: 'add', id: 'b', type: 'table' },
      { action: 'add', id: 'c', type: 'table' },
      { action: 'lock', id: 'b', locked: true },
    ]);
    const before = store.getSnapshot();
    expect(store.canReplace('a', 'chart', true)).toBe(false);
    expect(() =>
      store.dispatch({ action: 'moveGroup', ids: ['a', 'b'], dx: 0, dy: 1 }),
    ).toThrow();
    expect(() =>
      store.dispatch({ action: 'swap', id: 'a', otherId: 'b' }),
    ).toThrow();
    expect(store.getSnapshot()).toBe(before);
  });

  it('saves viewport layout and section state independently', () => {
    const store = createDashboard(blank(), registry);
    store.transaction([
      {
        action: 'sections',
        sections: [{ id: 'reports', title: 'Reports', collapsed: true }],
      },
      { action: 'add', id: 'a', type: 'table' },
      { action: 'add', id: 'b', type: 'table', sectionId: 'reports' },
    ]);
    store.dispatch({
      action: 'layout',
      breakpoint: 'phone',
      layout: [
        { id: 'a', x: 3, y: 0, width: 3, height: 2, pinnedAxis: 'width' },
      ],
    });
    store.dispatch({
      action: 'layout',
      breakpoint: 'phone',
      sectionId: 'reports',
      layout: [{ id: 'b', x: 6, y: 0, width: 3, height: 2 }],
    });
    const output = parseDashboard(
      serializeDashboard(store.getSnapshot()),
      registry,
    );
    expect(output.sections?.[0].collapsed).toBe(true);
    expect(dashboardWidgets(output, { breakpoint: 'phone' })[0]).toMatchObject({
      x: 3,
      pinnedAxis: 'width',
    });
    expect(
      dashboardWidgets(output, { sectionId: 'reports', breakpoint: 'phone' })[0]
        .x,
    ).toBe(6);
    expect(dashboardWidgets(output)[0].x).toBe(0);
  });

  it('preserves documents and independent IDs through nesting, transfer and templates', () => {
    const store = createDashboard(blank('source'), registry);
    store.transaction([
      { action: 'add', id: 'a', type: 'table' },
      { action: 'nested', id: 'a', dashboard: blank('nested') },
    ]);
    const before = store.getSnapshot();
    const out = transferDashboardWidget(
      before,
      blank('target'),
      { id: 'a', newId: 'b' },
      registry,
    );
    expect(out.source.widgets).toHaveLength(0);
    expect(out.target.widgets[0]).toMatchObject({
      id: 'b',
      dashboard: { id: 'nested' },
    });
    expect(store.getSnapshot()).toBe(before);
    const copy = instantiateDashboardTemplate(
      {
        id: 'template',
        title: 'Example',
        document: { ...out.target, revision: 10 },
      },
      'restored',
      registry,
    );
    expect(copy).toMatchObject({ id: 'restored', revision: 0 });
  });

  it('rejects invalid imports and combines matching shared filters with widget filters', () => {
    expect(() => parseDashboard('{"__proto__":{}}')).toThrow(
      'Invalid dashboard property',
    );
    expect(() => validateDashboard({ ...blank(), schemaVersion: 2 })).toThrow(
      'unsupported',
    );
    const store = createDashboard(blank(), registry);
    const shared = { id: 'a', field: 'quarter', value: 'Q3' };
    const scoped = { id: 'b', field: 'segment', value: 'commercial' };
    store.transaction([
      {
        action: 'add',
        id: 'a',
        type: 'table',
        dataBinding: { source: 'orders', filters: [scoped] },
      },
      {
        action: 'filters',
        filters: [
          shared,
          { id: 'c', field: 'size', value: 3, source: 'customers' },
        ],
      },
    ]);
    const board = store.getSnapshot();
    expect(dashboardWidgetFilters(board, board.widgets[0])).toEqual([
      shared,
      scoped,
    ]);
    expect(Object.isFrozen(board.widgets[0].dataBinding?.filters)).toBe(true);
  });

  it('validates generated widget types, binding fields and global filters against the host schema', async () => {
    const request = {
      prompt: 'Order trends',
      sources: [{ id: 'orders', fields: ['month'] }],
    };
    const store = createDashboard(blank(), registry);
    const valid = store.dispatch({
      action: 'add',
      id: 'a',
      type: 'chart',
      dataBinding: { source: 'orders', dimensions: ['month'] },
    });
    await expect(
      generateDashboard(async () => valid, request, registry),
    ).resolves.toEqual(valid);
    const proposal = {
      ...valid,
      filters: [{ id: 'filter', field: 'month', value: 1 }],
    };
    await expect(
      generateDashboard(
        async () => proposal,
        {
          ...request,
          sources: [...request.sources, { id: 'custom' }],
        },
        registry,
      ),
    ).resolves.toEqual(proposal);
    await expect(
      generateDashboard(
        async () => proposal,
        {
          ...request,
          sources: [
            ...request.sources,
            { id: 'customers', fields: ['segment'] },
          ],
        },
        registry,
      ),
    ).rejects.toThrow('unknown filter field');
    await expect(
      generateDashboard(
        async () => ({
          ...valid,
          filters: [{ id: 'filter', field: 'secret', value: 0 }],
        }),
        request,
        registry,
      ),
    ).rejects.toThrow('unknown filter field');
    await expect(
      generateDashboard(
        async () => ({
          ...valid,
          widgets: [{ ...valid.widgets[0], type: 'external' }],
        }),
        request,
        registry,
      ),
    ).rejects.toThrow('Unknown dashboard widget type');
  });
});

it('applies registered sizing and resize permissions to imported widgets and viewports', () => {
  const policy = createDashboardRegistry([
    {
      type: 'table',
      title: 'Table',
      defaultSize: { width: 3, height: 2 },
      minSize: { width: 2, height: 1 },
      capabilities: { resize: false },
    },
  ]);
  const widget = {
    id: 'imported',
    type: 'table',
    config: {},
    x: 0,
    y: 0,
    width: 3,
    height: 2,
  };
  const doc = { ...blank(), widgets: [widget] };
  const store = createDashboard(doc, policy);
  expect(store.getSnapshot().widgets[0].noResize).toBe(true);
  expect(
    store.dispatch({ action: 'resize', id: widget.id, width: 4, height: 2 })
      .widgets[0].width,
  ).toBe(3);
  expect(() =>
    store.dispatch({ action: 'layout', layout: [{ ...widget, width: 4 }] }),
  ).toThrow();
  expect(() =>
    validateDashboard(
      {
        ...doc,
        breakpointLayouts: [
          { id: 'phone', columns: 12, items: [{ ...widget, width: 1 }] },
        ],
      },
      policy,
    ),
  ).toThrow('registered size');
});

it('requires explicit removal of nested content before changing widget type', () => {
  const store = createDashboard(blank(), registry);
  store.transaction([
    { action: 'add', id: 'target', type: 'table' },
    { action: 'nested', id: 'target', dashboard: blank('child') },
  ]);
  expect(() =>
    store.dispatch({
      action: 'replace',
      id: 'target',
      type: 'chart',
      resize: true,
    }),
  ).toThrow('Remove the nested dashboard');
  expect(store.getSnapshot().widgets[0].dashboard?.id).toBe('child');
});

it('does not publish a child transaction or change its history when a parent rejects it', () => {
  const parent = createDashboard(blank('parent'), registry);
  parent.dispatch({ action: 'add', id: 'target', type: 'table' });
  parent.dispatch({
    action: 'nested',
    id: 'target',
    dashboard: blank('child'),
  });
  const child = createDashboardStore(
    blank('child'),
    registry,
    undefined,
    (next) => {
      parent.dispatch({ action: 'nested', id: 'target', dashboard: next });
    },
  );
  const listener = vi.fn();
  child.subscribe(listener);
  child.dispatch({ action: 'settings', settings: { columns: 6 } });
  expect(parent.getSnapshot().widgets[0].dashboard).toEqual(
    child.getSnapshot(),
  );

  // A stale child editor must not publish after its parent widget disappears.
  parent.dispatch({ action: 'remove', id: 'target' });
  const accepted = child.getSnapshot();
  const parentBefore = parent.getSnapshot();
  listener.mockClear();
  expect(() =>
    child.dispatch({ action: 'settings', settings: { columns: 8 } }),
  ).toThrow();
  expect(() => child.undo()).toThrow();
  expect(child.getSnapshot()).toBe(accepted);
  expect(parent.getSnapshot()).toBe(parentBefore);
  expect(child.canUndo()).toBe(true);
  expect(child.canRedo()).toBe(false);
  expect(listener).not.toHaveBeenCalled();
});

it('rejects a locally valid nested edit when the complete root exceeds its depth limit', () => {
  function chain(depth: number): DashboardDocument {
    const document = blank('child-' + depth);
    return depth === 0
      ? document
      : {
          ...document,
          widgets: [
            {
              id: 'target',
              type: 'table',
              config: {},
              x: 0,
              y: 0,
              width: 3,
              height: 2,
              dashboard: chain(depth - 1),
            },
          ],
        };
  }
  const initial = { ...chain(6), id: 'child' };
  const proposal = { ...chain(7), id: 'child' };
  const parent = createDashboard(blank('parent'), registry);
  parent.transaction([
    { action: 'add', id: 'target', type: 'table' },
    { action: 'nested', id: 'target', dashboard: initial },
  ]);
  const child = createDashboardStore(initial, registry, undefined, (next) => {
    parent.dispatch({ action: 'nested', id: 'target', dashboard: next });
  });
  const listener = vi.fn();
  child.subscribe(listener);
  const before = child.getSnapshot();
  const rootBefore = parent.getSnapshot();
  expect(() => validateDashboard(proposal, registry)).not.toThrow();
  expect(() => child.restore(proposal)).toThrow(
    'Invalid or unsupported dashboard document',
  );
  expect(child.getSnapshot()).toBe(before);
  expect(parent.getSnapshot()).toBe(rootBefore);
  expect(child.canUndo()).toBe(false);
  expect(child.canRedo()).toBe(false);
  expect(listener).not.toHaveBeenCalled();
});
