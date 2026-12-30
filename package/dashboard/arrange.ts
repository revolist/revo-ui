import { firstFreePosition } from './geometry';
import type { DashboardPolicy } from './policies';
import {
  changeLayout,
  dashboardOrder,
  isDashboardLayout,
  type DashboardWidget,
} from './layout';

function checkLayout(widgets: readonly DashboardWidget[], columns: number) {
  if (!isDashboardLayout(widgets, columns)) {
    throw new RangeError('Invalid dashboard layout');
  }
}

/** Fill free rectangles in reading order, retaining every span and locked position. */
export function arrangeDashboard<T extends DashboardWidget>(
  widgets: readonly T[],
  columns = 12,
): T[] {
  checkLayout(widgets, columns);
  const placed = widgets.filter((item) => item.locked);
  for (const widget of [...widgets].sort(dashboardOrder)) {
    if (!widget.locked) {
      const position = firstFreePosition(
        placed,
        { width: widget.width, height: widget.height },
        columns,
      );
      if (!position) {
        throw new RangeError('No space for dashboard widget');
      }
      placed.push({ ...widget, ...position });
    }
  }
  return placed.sort(dashboardOrder);
}

export type DashboardEdit =
  | { action: 'move'; x: number; y: number }
  | { action: 'resize'; width: number; height: number };

/** Apply an absolute position or span from a host control using the same constraints as dragging. */
export function editDashboardWidget<T extends DashboardWidget>(
  widgets: readonly T[],
  id: string,
  edit: DashboardEdit,
  { columns = 12, ...policy }: DashboardPolicy & { columns?: number } = {},
): readonly T[] {
  checkLayout(widgets, columns);
  const item = widgets.find((widget) => widget.id === id);
  if (!item) {
    throw new RangeError('Unknown dashboard widget');
  }
  const dx = edit.action === 'move' ? edit.x - item.x : edit.width - item.width;
  const dy =
    edit.action === 'move' ? edit.y - item.y : edit.height - item.height;
  if (!Number.isSafeInteger(dx) || !Number.isSafeInteger(dy)) {
    throw new RangeError('Expected integer dashboard coordinates');
  }
  return changeLayout(
    widgets,
    item,
    edit.action,
    { ...policy, dx, dy },
    columns,
  );
}
