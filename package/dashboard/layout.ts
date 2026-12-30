import {
  dashboardOrder,
  isDashboardLayout,
  type DashboardGesture,
  type DashboardWidget,
} from './layout-model';
import { placeCandidate } from './placement';
export * from './layout-model';
export { compactDashboard, place, placeCandidate } from './placement';

import { allowsPlacement, usesFloat, type DashboardPolicy } from './policies';
import { placeBelowCrossed, reorderRow, snapVertical } from './reorder';
import { changedSize, firstFreePosition, markManualSize } from './geometry';

/** Find the first free rectangle in reading order, including gaps above the last row. */
export function addDashboardWidget(
  widgets: readonly never[],
  widget: Omit<DashboardWidget, 'x' | 'y'>,
  columns?: number,
): DashboardWidget[];
export function addDashboardWidget<T extends DashboardWidget>(
  widgets: readonly T[],
  widget: Omit<T, 'x' | 'y'>,
  columns?: number,
): T[];
export function addDashboardWidget<T extends DashboardWidget>(
  widgets: readonly T[],
  widget: Omit<T, 'x' | 'y'>,
  columns = 12,
): T[] {
  const item = { ...widget, x: 0, y: 0 } as T;
  if (
    !isDashboardLayout([item], columns) ||
    widgets.some((w) => w.id === item.id)
  ) {
    throw new RangeError(
      'Expected a unique widget ID and valid dashboard spans',
    );
  }
  const position = firstFreePosition(
    widgets,
    { width: item.width, height: item.height },
    columns,
  );
  if (!position) {
    throw new RangeError('No space for dashboard widget');
  }
  return [...widgets, { ...item, ...position }].sort(dashboardOrder);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

export interface DashboardDelta extends DashboardPolicy {
  dx: number;
  dy: number;
  edge?: string;
  preview?: boolean;
  onBlocked?: (widget: DashboardWidget) => void;
}

export function resizeWidget<T extends DashboardWidget>(
  item: T,
  delta: DashboardDelta,
  columns: number,
) {
  const { dx, dy, edge = 'se' } = delta;
  const left = edge.includes('w');
  const top = edge.includes('n');
  const limit = left ? item.x + item.width : columns - item.x;
  const bottom = top ? item.y + item.height : Number.MAX_SAFE_INTEGER;
  const width = clamp(
    item.width + (left ? -dx : dx),
    item.minWidth ?? 1,
    Math.min(limit, item.maxWidth ?? columns),
  );
  const height = clamp(
    item.height + (top ? -dy : dy),
    item.minHeight ?? 1,
    Math.min(bottom, item.maxHeight ?? bottom),
  );
  const x = left ? item.x + item.width - width : item.x;
  const y = top ? item.y + item.height - height : item.y;
  const box = { ...item, x, y, width, height };
  const { horizontal, vertical } = changedSize(item, box);
  return markManualSize(box, horizontal, vertical);
}

function sameBox(a: DashboardWidget, b: DashboardWidget) {
  return (
    a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
  );
}

export function changeLayout<T extends DashboardWidget>(
  widgets: readonly T[],
  item: T,
  action: DashboardGesture,
  delta: DashboardDelta,
  columns: number,
) {
  if (item.locked || (action === 'move' ? item.noMove : item.noResize)) {
    return widgets;
  }
  const x = clamp(item.x + delta.dx, 0, columns - item.width);
  const bottom = Math.max(
    0,
    ...widgets.filter((w) => w.id !== item.id).map((w) => w.y + w.height),
  );
  const y = clamp(
    item.y + delta.dy,
    0,
    usesFloat(delta)
      ? Number.MAX_SAFE_INTEGER - item.height
      : Math.max(item.y, bottom),
  );
  const target =
    action === 'move' ? { ...item, x, y } : resizeWidget(item, delta, columns);
  if (sameBox(target, item)) {
    return widgets;
  }
  if (
    action === 'move' &&
    (delta.collision === undefined ||
      delta.collision === 'auto' ||
      delta.collision === 'reorder')
  ) {
    return moveWidget(widgets, item, target, delta, columns);
  }
  return placeCandidate(widgets, target, columns, action, delta);
}

function moveWidget<T extends DashboardWidget>(
  widgets: readonly T[],
  item: T,
  target: T,
  delta: DashboardDelta,
  columns: number,
) {
  if (delta.preview && !usesFloat(delta)) {
    target = snapVertical(widgets, item, target);
    if (target === item) {
      return widgets;
    }
  }
  const row = reorderRow(widgets, item, target, delta);
  if (row) {
    return validatedReorder(widgets, row, item, delta, columns);
  }
  const swap = widgets.find((w) => !w.locked && sameBox(w, target));
  if (swap && delta.collision !== 'reorder') {
    const next = widgets.map((widget) => {
      if (widget === item) {
        return target;
      }
      return widget === swap ? { ...swap, x: item.x, y: item.y } : widget;
    });
    return validatedReorder(
      widgets,
      next.sort(dashboardOrder),
      item,
      delta,
      columns,
    );
  }
  const reordered = placeBelowCrossed(widgets, item, target);
  if (!reordered) {
    return placeCandidate(widgets, target, columns, 'move', delta);
  }
  const result = placeCandidate(
    reordered.widgets,
    reordered.target,
    columns,
    'move',
    { ...delta, current: item },
  );
  return result === reordered.widgets ? widgets : result;
}

function validatedReorder<T extends DashboardWidget>(
  widgets: readonly T[],
  reordered: readonly T[],
  current: T,
  delta: Omit<DashboardDelta, 'dx'>,
  columns: number,
) {
  const candidate = reordered.find((widget) => widget.id === current.id)!;
  if (
    isDashboardLayout(reordered, columns) &&
    allowsPlacement(delta.constraints, {
      action: 'move',
      current,
      candidate,
      columns,
    })
  ) {
    return reordered;
  }
  delta.onBlocked?.(candidate);
  return widgets;
}

/** A phone edits reading order while retaining each desktop span. */
export function changeStack<T extends DashboardWidget>(
  widgets: readonly T[],
  item: T,
  action: DashboardGesture,
  movement: Omit<DashboardDelta, 'dx'>,
  columns: number,
) {
  if (item.locked || (action === 'move' && item.noMove)) {
    return widgets;
  }
  if (action === 'resize') {
    return changeLayout(widgets, item, action, { dx: 0, ...movement }, columns);
  }
  const ordered = [...widgets].sort(dashboardOrder);
  const index = ordered.findIndex((w) => w.id === item.id);
  const destination = clamp(index + movement.dy, 0, ordered.length - 1);
  if (index === destination) {
    return widgets;
  }
  const target = ordered[destination];
  if (movement.collision === 'prevent' || target.locked) {
    movement.onBlocked?.(target);
    return widgets;
  }
  if (movement.collision === 'swap') {
    ordered[index] = target;
    ordered[destination] = item;
  } else {
    ordered.splice(index, 1);
    ordered.splice(destination, 0, item);
  }
  const nextOrder = stackOrder(ordered, columns);
  const blocker = nextOrder.find(
    (w, index) => w.locked && !sameBox(w, ordered[index]),
  );
  if (blocker) {
    movement.onBlocked?.(blocker);
    return widgets;
  }
  return validatedReorder(widgets, nextOrder, item, movement, columns);
}

function stackOrder<T extends DashboardWidget>(
  ordered: readonly T[],
  columns: number,
) {
  let x = 0;
  let y = 0;
  let bottom = 0;
  return ordered.map((widget) => {
    if (x + widget.width > columns) {
      x = 0;
      y = bottom;
    }
    const next = { ...widget, x, y };
    x += widget.width;
    bottom = Math.max(bottom, y + widget.height);
    return next;
  });
}
