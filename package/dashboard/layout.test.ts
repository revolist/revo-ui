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
  const first = addDashboardWidget([], { id: 'a', width: 3, height: 2 });
  expect(first).toEqual([{ id: 'a', x: 0, y: 0, width: 3, height: 2 }]);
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
it('moves down past a crossed card, preserving both unequal sizes', () => {
  const small = { id: 'small', x: 0, y: 0, width: 3, height: 2 };
  const large = { id: 'large', x: 0, y: 2, width: 4, height: 3 };
  const aside = { id: 'aside', x: 4, y: 0, width: 2, height: 2 };
  const widgets = [small, large, aside];
  const next = changeLayout(
    widgets,
    small,
    'move',
    { dx: 0, dy: 2, float: true },
    6,
  );

  expect(next).toEqual([{ ...large, y: 0 }, aside, { ...small, y: 3 }]);
  expect(isDashboardLayout(next, 6)).toBe(true);
  expect(widgets[1].y).toBe(2);

  const locked = [small, { ...large, locked: true }, aside];
  expect(changeLayout(locked, small, 'move', { dx: 0, dy: 2 }, 6)).toBe(locked);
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
  const next = changeStack(initial, c, 'move', { dy: -2 }, 6);
  expect(next).toEqual([
    { ...c, y: 0 },
    { ...a, y: 3 },
    { ...b, y: 3 },
  ]);
  expect(changeStack(next, next[0], 'move', { dy: -1 }, 6)).toBe(next);
  expect(changeStack(initial, c, 'resize', { dy: 2 }, 6).at(-1)?.height).toBe(
    5,
  );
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

it('reserves locked positions during moves, resize, compaction and reordering', () => {
  const fixed = { ...b, locked: true };
  const widgets = [a, fixed, c];
  expect(changeLayout(widgets, a, 'move', { dx: 3, dy: 0 }, 6)).toBe(widgets);
  expect(changeLayout(widgets, a, 'resize', { dx: 1, dy: 0 }, 6)).toBe(widgets);
  expect(changeLayout(widgets, fixed, 'move', { dx: 0, dy: 3 }, 6)).toBe(
    widgets,
  );
  expect(changeStack(widgets, c, 'move', { dy: -2 }, 6)).toBe(widgets);
  expect(compactDashboard([{ ...fixed, y: 4 }])[0].y).toBe(4);
  expect(isDashboardLayout([{ ...a, locked: 1 }])).toBe(false);
});
it('keeps the opposite corner anchored and respects direct gesture restrictions', () => {
  const item = { ...a, x: 2, y: 3 };
  expect(
    changeLayout([item], item, 'resize', { dx: -5, dy: -5, edge: 'nw' }, 6)[0],
  ).toMatchObject({ x: 0, y: 1, width: 5, height: 4 });
  const readOnly = { ...a, noMove: true, noResize: true };
  const widgets = [readOnly, b];
  expect(changeLayout(widgets, readOnly, 'move', { dx: 1, dy: 1 }, 6)).toBe(
    widgets,
  );
  expect(changeLayout(widgets, readOnly, 'resize', { dx: 1, dy: 1 }, 6)).toBe(
    widgets,
  );
  expect(
    changeLayout(widgets, b, 'move', { dx: -3, dy: 0 }, 6)[1],
  ).toMatchObject({ id: 'a', x: 3 });
});
it('preserves gaps on request while still resolving collisions', () => {
  const spaced = [a, { ...b, y: 4 }];
  const next = changeLayout(
    spaced,
    a,
    'move',
    { dx: 0, dy: 7, float: true },
    6,
  );
  expect(next.map((w) => w.y)).toEqual([4, 7]);
  expect(compactDashboard(next).map((w) => w.y)).toEqual([0, 0]);
  expect(
    changeLayout(spaced, a, 'resize', { dx: 3, dy: 1, float: true }, 6)[1].y,
  ).toBe(4);
});

it('keeps partial horizontal drags in the row and advances keyboard edits immediately', () => {
  for (const item of [a, b]) {
    const sign = item === a ? 1 : -1;
    const move = (tracks: number, preview = true) =>
      changeLayout(
        initial,
        item,
        'move',
        { dx: tracks * sign, dy: 0, preview },
        6,
      );
    expect(move(1)).toBe(initial);
    for (const next of [move(2), move(3), move(1, false)]) {
      expect(next).toEqual([{ ...b, x: 0 }, { ...a, x: 3 }, c]);
    }
  }
});
it('moves across unequal widths while preserving a gap and respecting a locked neighbor', () => {
  const wide = { ...b, x: 4, width: 5 };
  const row = [a, wide];
  expect(changeLayout(row, a, 'move', { dx: 4, dy: 0 }, 9)).toEqual([
    { ...wide, x: 1 },
    { ...a, x: 6 },
  ]);
  const locked = [a, { ...wide, locked: true }];
  expect(changeLayout(locked, a, 'move', { dx: 4, dy: 0 }, 9)).toBe(locked);
});

it('previews the nearest vertical swap across multiple rows and respects locks', () => {
  const lane: DashboardWidget[] = [0, 4, 8].map((y) => ({
    ...a,
    id: String(y),
    y,
    height: 4,
    x: 3,
    width: 4,
  }));
  const drag = (dy: number) =>
    changeLayout(
      lane,
      lane[2],
      'move',
      { dx: -1, dy, preview: true, float: false },
      12,
    );
  expect(drag(-1)).toBe(lane);
  expect(drag(-5).map((w) => w.id)).toEqual(['0', '8', '4']);
  expect(drag(-7).map((w) => w.id)).toEqual(['8', '4', '0']);
  lane[1] = { ...lane[1], locked: true };
  expect(drag(-4)).toBe(lane);
});
