import { expect, it } from 'vitest';
import {
  addDashboardWidget,
  changeLayout,
  changeStack,
  compactDashboard,
  isDashboardLayout,
  type DashboardWidget,
} from './layout';

const a = {
  id: 'a',
  x: 0,
  y: 0,
  width: 3,
  height: 2,
  minWidth: 2,
  maxHeight: 4,
};
const b = { ...a, id: 'b', x: 3 };
const c = { id: 'c', x: 0, y: 2, width: 6, height: 3 };
const initial = [a, b, c];

it('fills the first available gap and closes gaps after removal', () => {
  const added = addDashboardWidget<DashboardWidget>(
    [a, c],
    { id: 'd', width: 3, height: 1 },
    6,
  );
  expect(added[1]).toMatchObject({ id: 'd', x: 3, y: 0 });
  expect(compactDashboard([c])).toEqual([{ ...c, y: 0 }]);
  expect(() => addDashboardWidget<DashboardWidget>(initial, a, 6)).toThrow();
  expect(() =>
    addDashboardWidget<DashboardWidget>(
      [],
      { id: 'a', width: 7, height: 1 },
      6,
    ),
  ).toThrow();
});
it('swaps neighbors and preserves unrelated widgets and input', () => {
  const before = structuredClone(initial);
  const next = changeLayout(initial, a, 'move', { dx: 3, dy: 0 }, 6);
  expect(next).toEqual([{ ...b, x: 0 }, { ...a, x: 3 }, c]);
  expect(initial).toEqual(before);
});
it('honors spans and pushes a chain of collisions below the new size', () => {
  const next = changeLayout(initial, a, 'resize', { dx: 30, dy: 30 }, 6);
  expect(next).toEqual([
    { ...a, width: 6, height: 4 },
    { ...b, y: 4 },
    { ...c, y: 6 },
  ]);
  expect(
    changeLayout(initial, a, 'resize', { dx: -10, dy: -4 }, 6)[0],
  ).toMatchObject({ width: 2, height: 1 });
  expect(changeLayout(initial, b, 'resize', { dx: 1, dy: 0 }, 6)).toBe(initial);
});
it('reorders phone rows without discarding desktop spans', () => {
  const next = changeStack(initial, c, 'move', -2, 6);
  expect(next).toEqual([
    { ...c, y: 0 },
    { ...a, y: 3 },
    { ...b, y: 3 },
  ]);
  expect(changeStack(next, next[0], 'move', -1, 6)).toBe(next);
  expect(changeStack(initial, c, 'resize', 2, 6).at(-1)?.height).toBe(5);
});
it('rejects invalid saved layouts', () => {
  expect(isDashboardLayout(JSON.parse(JSON.stringify(initial)), 6)).toBe(true);
  for (const bad of [
    null,
    {},
    [a, a],
    [a, { ...b, x: 2 }],
    [{ ...b, width: 4 }],
    [{ ...a, x: null }],
    [{ ...a, y: -1 }],
    [{ ...a, height: 2.5 }],
    [{ ...a, minWidth: 4 }],
  ]) {
    expect(isDashboardLayout(bad, 6)).toBe(false);
  }
});
it('keeps dense mixed layouts disjoint through repeated moves and resizes', () => {
  let widgets: readonly DashboardWidget[] = initial;
  for (let i = 0; i < 120; i++) {
    const widget = widgets[i % 3];
    widgets = changeLayout(
      widgets,
      widget,
      i % 2 ? 'move' : 'resize',
      { dx: (i % 7) - 3, dy: (i % 5) - 2 },
      6,
    );
    expect(isDashboardLayout(widgets, 6)).toBe(true);
    expect(widgets.map((w) => w.id).sort()).toEqual(['a', 'b', 'c']);
  }
});
