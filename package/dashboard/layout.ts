/** Zero-based column and row. Width and height are spans in grid tracks. */
export interface DashboardWidget {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
}

export type DashboardAction = 'move' | 'resize';

export function dashboardOrder(a: DashboardWidget, b: DashboardWidget) {
  return a.y - b.y || a.x - b.x;
}

function intersects(a: DashboardWidget, b: DashboardWidget) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

function validRange(value: number, min = 1, max = Number.MAX_SAFE_INTEGER) {
  return (
    [min, value, max].every(Number.isSafeInteger) &&
    min >= 1 &&
    value >= min &&
    value <= max
  );
}

function fits(item: DashboardWidget, columns: number) {
  return (
    validRange(item.width, item.minWidth, item.maxWidth) &&
    validRange(item.height, item.minHeight, item.maxHeight) &&
    Number.isSafeInteger(item.x) &&
    item.x >= 0 &&
    item.x + item.width <= columns &&
    Number.isSafeInteger(item.y) &&
    item.y >= 0
  );
}

/** Check saved geometry before binding it to a dashboard. */
export function isDashboardLayout(
  widgets: unknown,
  columns = 12,
): widgets is DashboardWidget[] {
  if (!Array.isArray(widgets) || !validRange(columns)) {
    return false;
  }
  const seen: DashboardWidget[] = [];
  for (const item of widgets) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.id ||
      !fits(item, columns) ||
      seen.some((w) => w.id === item.id || intersects(w, item))
    ) {
      return false;
    }
    seen.push(item);
  }
  return true;
}

/** Find the first free rectangle in reading order, including gaps above the last row. */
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
  const rows = new Set([0, ...widgets.map((w) => w.y + w.height)]);
  for (const y of [...rows].sort((a, b) => a - b)) {
    for (let x = 0; x <= columns - item.width; x++) {
      const next = { ...item, x, y };
      if (!widgets.some((w) => intersects(next, w))) {
        return [...widgets, next].sort(dashboardOrder);
      }
    }
  }
  throw new RangeError('No space for dashboard widget');
}

function settle<T extends DashboardWidget>(item: T, placed: T[]) {
  // Push through occupied rows, then stop directly above the first obstruction.
  let y = item.y;
  for (const other of [...placed].sort(dashboardOrder)) {
    if (intersects({ ...item, y }, other)) {
      y = other.y + other.height;
    }
  }
  let top = 0;
  for (const other of placed) {
    if (
      other.y + other.height <= y &&
      intersects({ ...item, y: other.y }, other)
    ) {
      top = Math.max(top, other.y + other.height);
    }
  }
  return { ...item, y: top };
}

/** Close vertical gaps without changing columns, for example after removal. */
export function compactDashboard<T extends DashboardWidget>(
  widgets: readonly T[],
) {
  const result: T[] = [];
  for (const item of [...widgets].sort(dashboardOrder)) {
    result.push(settle(item, result));
  }
  return result.sort(dashboardOrder);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function resize(
  item: DashboardWidget,
  dx: number,
  dy: number,
  columns: number,
) {
  const limit = Math.min(columns - item.x, item.maxWidth ?? columns);
  const width = clamp(item.width + dx, item.minWidth ?? 1, limit);
  const height = clamp(
    item.height + dy,
    item.minHeight ?? 1,
    item.maxHeight ?? Number.MAX_SAFE_INTEGER,
  );
  return { ...item, width, height };
}

export function changeLayout(
  widgets: readonly DashboardWidget[],
  item: DashboardWidget,
  action: DashboardAction,
  delta: { dx: number; dy: number },
  columns: number,
) {
  const { dx, dy } = delta;
  const x = clamp(item.x + dx, 0, columns - item.width);
  const bottom = Math.max(
    0,
    ...widgets.filter((w) => w.id !== item.id).map((w) => w.y + w.height),
  );
  const y = clamp(item.y + dy, 0, Math.max(item.y, bottom));
  const target =
    action === 'move' ? { ...item, x, y } : resize(item, dx, dy, columns);
  if (
    target.x === item.x &&
    target.y === item.y &&
    target.width === item.width &&
    target.height === item.height
  ) {
    return widgets;
  }
  const others = widgets.filter((w) => w.id !== item.id).sort(dashboardOrder);
  // An equal-size swap keeps a dense row intact instead of pushing its neighbour down.
  const swap = others.find(
    (w) =>
      w.x === target.x &&
      w.y === target.y &&
      w.width === item.width &&
      w.height === item.height,
  );
  if (action === 'move' && swap) {
    const moved = { ...swap, x: item.x, y: item.y };
    if (!intersects(moved, target)) {
      return [...others.filter((w) => w !== swap), moved, target].sort(
        dashboardOrder,
      );
    }
  }
  const placed = [target];
  for (const other of others) {
    placed.push(settle(other, placed));
  }
  return placed.sort(dashboardOrder);
}

/** A phone edits reading order while retaining each desktop span. */
export function changeStack(
  widgets: readonly DashboardWidget[],
  item: DashboardWidget,
  action: DashboardAction,
  dy: number,
  columns: number,
) {
  if (action === 'resize') {
    return changeLayout(widgets, item, action, { dx: 0, dy }, columns);
  }
  const ordered = [...widgets].sort(dashboardOrder);
  const index = ordered.findIndex((w) => w.id === item.id);
  const destination = clamp(index + dy, 0, ordered.length - 1);
  if (index === destination) {
    return widgets;
  }
  ordered.splice(index, 1);
  ordered.splice(destination, 0, item);
  let x = 0,
    y = 0,
    bottom = 0;
  return ordered.map((w) => {
    if (x + w.width > columns) {
      x = 0;
      y = bottom;
    }
    const next = { ...w, x, y };
    x += w.width;
    bottom = Math.max(bottom, y + w.height);
    return next;
  });
}
