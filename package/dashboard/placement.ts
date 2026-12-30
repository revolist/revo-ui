import { intersects } from './geometry';
import {
  dashboardOrder,
  fits,
  isDashboardLayout,
  type DashboardGesture,
  type DashboardWidget,
} from './layout-model';
import { allowsPlacement, usesFloat, type DashboardPolicy } from './policies';

interface PlacementPolicy extends DashboardPolicy {
  onBlocked?: (widget: DashboardWidget) => void;
  current?: DashboardWidget;
}
type PlacementAction = DashboardGesture | 'add';

function settle<T extends DashboardWidget>(
  item: T,
  placed: readonly T[],
  floating = false,
) {
  // The earlier rectangles are ordered by row. One pass finds both the first
  // free row below collisions and the highest support beneath that row.
  let y = item.y;
  let top = 0;
  const right = item.x + item.width;
  for (const other of placed) {
    if (other.y >= y + item.height) {
      break;
    }
    if (other.x >= right || other.x + other.width <= item.x) {
      continue;
    }
    const bottom = other.y + other.height;
    y = Math.max(y, bottom);
    top = Math.max(top, bottom);
  }
  return { ...item, y: floating ? y : top };
}

function insertInOrder<T extends DashboardWidget>(widgets: T[], widget: T) {
  let left = 0;
  let right = widgets.length;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (dashboardOrder(widgets[mid], widget) <= 0) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }
  widgets.splice(left, 0, widget);
}

/** Close vertical gaps without changing columns, for example after removal. */
export function compactDashboard<T extends DashboardWidget>(
  widgets: readonly T[],
) {
  const result = widgets.filter((item) => item.locked).sort(dashboardOrder);
  for (const item of [...widgets].sort(dashboardOrder)) {
    if (!item.locked) {
      insertInOrder(result, settle(item, result));
    }
  }
  return result;
}

/** Place a new or edited rectangle, preserving stationary widgets first. */
export function place<T extends DashboardWidget>(
  widgets: readonly T[],
  target: T,
  floating = false,
  onBlocked?: PlacementPolicy['onBlocked'],
) {
  const ordered = widgets
    .filter((w) => w.id !== target.id)
    .sort(dashboardOrder);
  const fixed = ordered.filter((w) => w.locked);
  const blocked = fixed.find((w) => intersects(target, w));
  if (blocked) {
    onBlocked?.(blocked);
    return widgets;
  }
  insertInOrder(fixed, target);
  const placed = fixed;
  for (const other of ordered) {
    if (!other.locked) {
      const settled = settle(other, placed, floating);
      if (!Number.isSafeInteger(settled.y + settled.height)) {
        onBlocked?.(other);
        return widgets;
      }
      insertInOrder(placed, settled);
    }
  }
  return placed;
}

/** Apply policy to an exact candidate, including visible-to-saved resize projections. */
export function placeCandidate<T extends DashboardWidget>(
  widgets: readonly T[],
  target: T,
  columns: number,
  action: PlacementAction,
  delta: PlacementPolicy,
): readonly T[] {
  const current =
    delta.current ?? widgets.find((item) => item.id === target.id);
  if (
    !fits(target, columns) ||
    !allowsPlacement(delta.constraints, {
      action,
      current,
      candidate: target,
      columns,
    })
  ) {
    delta.onBlocked?.(target);
    return widgets;
  }
  const collision = delta.collision;
  if (collision === 'prevent' || collision === 'swap') {
    return placeWithoutPush(widgets, target, {
      columns,
      action,
      ...delta,
      current,
    });
  }
  return place(widgets, target, usesFloat(delta), delta.onBlocked);
}

function placeWithoutPush<T extends DashboardWidget>(
  widgets: readonly T[],
  target: T,
  {
    current,
    columns,
    action,
    collision,
    constraints,
    onBlocked,
  }: PlacementPolicy & {
    columns: number;
    action: PlacementAction;
  },
): readonly T[] {
  const blocked = widgets.find(
    (widget) => widget !== current && intersects(widget, target),
  );
  if (!blocked) {
    return [...widgets.filter((widget) => widget !== current), target].sort(
      dashboardOrder,
    );
  }
  if (collision === 'swap' && current && action === 'move' && !blocked.locked) {
    const moved = { ...blocked, x: current.x, y: current.y };
    const candidate = { ...target, x: blocked.x, y: blocked.y };
    const next = [
      ...widgets.filter((widget) => widget !== current && widget !== blocked),
      candidate,
      moved,
    ];
    if (
      isDashboardLayout(next, columns) &&
      allowsPlacement(constraints, { action, current, candidate, columns })
    ) {
      return next.sort(dashboardOrder);
    }
  }
  onBlocked?.(blocked);
  return widgets;
}
