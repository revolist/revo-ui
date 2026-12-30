import { h } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it } from 'vitest';
import { createDashboard, createDashboardRegistry } from '../model';
import { mountDashboardBuilder, type MountedDashboardBuilder } from './mount';
import type { DashboardBuilderProps } from './types';

const root = document.createElement('div');
document.body.append(root);
const registry = createDashboardRegistry([
  { type: 'metric', title: 'Metric', defaultSize: { width: 3, height: 2 } },
]);
let mount: MountedDashboardBuilder | undefined;

function props(id: string): DashboardBuilderProps {
  const dashboard = createDashboard(
    { schemaVersion: 1, id, revision: 0, settings: {}, widgets: [] },
    registry,
  );
  dashboard.dispatch({ action: 'add', type: 'metric', id: 'widget' });
  return { dashboard, registry, widgets: {}, mode: 'edit', stackBelow: 0 };
}

function configure() {
  const button = [...root.querySelectorAll('button')].find(
    (button) => button.textContent === 'Configure',
  )!;
  act(() => button.click());
  expect(root.querySelector('[aria-label="Configure widget"]')).toBeTruthy();
}

afterEach(() => {
  act(() => mount?.destroy());
  mount = undefined;
});

it('closes the inspector when the store or its document changes', () => {
  const first = props('first');
  const second = props('second');
  act(() => {
    mount = mountDashboardBuilder(root, first);
  });
  configure();
  const width = root.querySelector<HTMLInputElement>(
    '[aria-label="Configure widget"] input[type=number]',
  )!;
  act(() => {
    width.value = '5';
    width.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const before = second.dashboard.getSnapshot();
  act(() => mount!.update(second));
  expect(root.querySelector('[aria-label="Configure widget"]')).toBeNull();
  expect(second.dashboard.getSnapshot()).toBe(before);

  configure();
  expect(
    root.querySelector<HTMLInputElement>(
      '[aria-label="Configure widget"] input[type=number]',
    )!.value,
  ).toBe('3');
  act(() => {
    second.dashboard.reset(first.dashboard.getSnapshot());
  });
  expect(root.querySelector('[aria-label="Configure widget"]')).toBeNull();
});

it('keeps untouched size controls and previews current after an external resize', () => {
  const options = props('report');
  act(() => {
    mount = mountDashboardBuilder(root, options);
  });
  configure();
  act(() => {
    options.dashboard.dispatch({
      action: 'resize',
      id: 'widget',
      width: 4,
      height: 2,
    });
  });
  const preview = root.querySelector('[aria-label="Widget preview"]')!;
  expect(preview.textContent).toContain('4 columns');
  const [width] = root.querySelectorAll<HTMLInputElement>(
    '[aria-label="Configure widget"] input[type=number]',
  );
  expect(width.value).toBe('4');

  act(() => {
    width.value = '5';
    width.dispatchEvent(new Event('input', { bubbles: true }));
  });
  act(() => {
    options.dashboard.dispatch({
      action: 'resize',
      id: 'widget',
      width: 6,
      height: 2,
    });
  });
  expect(
    root.querySelector('[aria-label="Configure widget"] [role="alert"]')
      ?.textContent,
  ).toContain('This widget changed');
});

it('keeps resize operable with a configured south edge', () => {
  const options = props('report');
  const store = options.dashboard;
  const snapshot = store.getSnapshot();
  store.reset({
    ...snapshot,
    widgets: [{ ...snapshot.widgets[0], resizeHandles: ['s'] }],
  });

  act(() => {
    mount = mountDashboardBuilder(root, options);
  });
  const handle = root.querySelector('[data-rv-resize="s"]')!;
  expect(handle).toBeTruthy();
  act(() =>
    handle.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    ),
  );
  expect(store.getSnapshot().widgets[0].height).toBe(3);
});
