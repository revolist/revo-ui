import { expect, it } from 'vitest';
import { editDashboardWidget } from './arrange';
import {
  canPlaceDashboardWidget,
  canReplaceDashboardWidget,
  moveDashboardWidgets,
  swapDashboardWidgets,
} from './commands';
import { dashboardAspectRatio } from './policies';

const left = { id: 'left', x: 0, y: 0, width: 3, height: 2 };
const right = { ...left, id: 'right', x: 3 };
const widgets = [left, right];

it('checks exact add or replace feasibility before committing', () => {
  expect(canPlaceDashboardWidget(widgets, { ...left, id: 'new' })).toBe(false);
  expect(canPlaceDashboardWidget(widgets, left)).toBe(true);
  expect(
    canPlaceDashboardWidget(widgets, { ...left, y: Number.MAX_SAFE_INTEGER }),
  ).toBe(false);
  expect(canReplaceDashboardWidget(widgets, 'left', { minWidth: 4 })).toBe(
    false,
  );
  expect(canReplaceDashboardWidget(widgets, 'left', { minWidth: 3 })).toBe(
    true,
  );
  expect(canReplaceDashboardWidget(widgets, 'unknown', {})).toBe(false);
});

it('applies explicit prevention, swapping and pushing while retaining auto behavior', () => {
  const request = { action: 'move', x: 3, y: 0 } as const;
  expect(
    editDashboardWidget(widgets, 'left', request, { collision: 'prevent' }),
  ).toBe(widgets);
  const swapped = [
    { ...right, x: left.x },
    { ...left, x: right.x },
  ];
  expect(
    editDashboardWidget(widgets, 'left', request, { collision: 'swap' }),
  ).toEqual(swapped);
  expect(editDashboardWidget(widgets, 'left', request)).toEqual(swapped);
  expect(
    editDashboardWidget(widgets, 'left', request, { collision: 'push' }),
  ).toEqual([
    { ...left, x: 3 },
    { ...right, y: 2 },
  ]);
});

it('evaluates widget constraints before committing and preserves gaps when compaction is disabled', () => {
  const move = { action: 'move', x: 0, y: 9 } as const;
  expect(
    editDashboardWidget([left], 'left', move, { compaction: 'none' })[0].y,
  ).toBe(9);
  expect(
    editDashboardWidget([left], 'left', move, { compaction: 'vertical' })[0].y,
  ).toBe(0);
  expect(
    editDashboardWidget(
      widgets,
      'left',
      { action: 'resize', width: 4, height: 2 },
      {
        constraints: [dashboardAspectRatio(3 / 2)],
      },
    ),
  ).toBe(widgets);
  expect(
    editDashboardWidget(
      widgets,
      'left',
      { action: 'resize', width: 6, height: 4 },
      {
        constraints: [dashboardAspectRatio(3 / 2)],
      },
    )[0].width,
  ).toBe(6);
});

it('performs group moves and swaps atomically when destinations fit the existing spans', () => {
  expect(swapDashboardWidgets(widgets, 'left', 'right')).toEqual([
    { ...right, x: 0 },
    { ...left, x: 3 },
  ]);
  const locked = [left, { ...right, locked: true }];
  expect(swapDashboardWidgets(locked, 'left', 'right')).toBe(locked);
  expect(
    moveDashboardWidgets(locked, ['left', 'right'], { dx: 0, dy: 2 }),
  ).toBe(locked);
  expect(
    moveDashboardWidgets(widgets, ['left', 'right'], { dx: 0, dy: 2 }),
  ).toEqual([
    { ...left, y: 2 },
    { ...right, y: 2 },
  ]);
  expect(
    moveDashboardWidgets(widgets, ['left', 'right'], { dx: -1, dy: 0 }),
  ).toBe(widgets);
  expect(moveDashboardWidgets(widgets, ['left'], { dx: 1, dy: 0 })).toBe(
    widgets,
  );
});
