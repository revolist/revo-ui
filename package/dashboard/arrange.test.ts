import { expect, it } from 'vitest';
import { arrangeDashboard, editDashboardWidget } from './arrange';
import { isDashboardLayout } from './layout';

const sales = {
  id: 'sales',
  x: 2,
  y: 4,
  width: 2,
  height: 2,
  noResize: true,
  report: { query: 'bookings', currency: 'USD' },
};
const fixed = { ...sales, id: 'fixed', x: 0, y: 0, locked: true };
const budget = {
  ...sales,
  id: 'budget',
  x: 0,
  y: 2,
  noResize: false,
  height: 1,
};
const widgets = [fixed, budget, sales];

it('fills horizontal and vertical gaps around pins without changing spans or domain fields', () => {
  const result = arrangeDashboard(widgets, 4);
  expect(result).toEqual([
    fixed,
    { ...budget, x: 2, y: 0 },
    { ...sales, x: 2, y: 1 },
  ]);
  expect(isDashboardLayout(result, 4)).toBe(true);
  expect(result[2].report).toBe(sales.report);
  expect(arrangeDashboard(result, 4)).toEqual(result);
  expect(sales.y).toBe(4);
  expect(() => arrangeDashboard(widgets, 3)).toThrow(RangeError);
});
it('applies host edits with the same locks and collision rules as direct manipulation', () => {
  const resized = { action: 'resize', width: 4, height: 3 } as const;
  expect(editDashboardWidget(widgets, 'sales', resized)).toBe(widgets);
  const expanded = editDashboardWidget(widgets, 'budget', resized, {
    columns: 4,
  });
  expect(expanded.find((w) => w.id === 'sales')).toEqual({ ...sales, y: 5 });
  const moved = editDashboardWidget(
    widgets,
    'sales',
    { action: 'move', x: 2, y: 0 },
    { columns: 4 },
  );
  expect(moved.find((w) => w.id === 'sales')).toEqual({ ...sales, y: 0 });
  expect(
    editDashboardWidget(moved, 'sales', { action: 'move', x: 0, y: 0 }),
  ).toBe(moved);
  expect(() => editDashboardWidget(widgets, 'missing', resized)).toThrow(
    RangeError,
  );
  expect(() =>
    editDashboardWidget(widgets, 'budget', { ...resized, width: 1.5 }),
  ).toThrow(RangeError);
});
