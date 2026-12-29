import {
  changedSize,
  firstFreePosition,
  intersects,
  markManualSize,
  type WidgetRect,
} from './geometry';

/** Dashboard or per-widget axes for filling vacant grid cells. */
export type DashboardGapFill = 'off' | 'horizontal' | 'vertical' | 'both';

/** Zero-based column and row. Width and height are spans in grid tracks. */
export interface DashboardWidget extends WidgetRect {
  /** Unique key matching data-rv-widget. */
  id: string;
  /** Minimum width in columns. */
  minWidth?: number;
  /** Minimum height in rows. */
  minHeight?: number;
  /** Maximum width in columns. */
  maxWidth?: number;
  /** Maximum height in rows. */
  maxHeight?: number;
  /** Fix the rectangle during direct edits, compaction and collision resolution. */
  locked?: boolean;
  /** Disable direct manipulation without preventing automatic displacement. */
  noMove?: boolean;
  /** Keep grid spans fixed while allowing moves, collision resolution and packing. */
  noResize?: boolean;
  /** Grow to fit the natural height of the widget’s data-rv-content element. */
  sizeToContent?: boolean;
  /** Override the dashboard gap-fill mode for this widget. */
  gapFill?: DashboardGapFill;
}

export type DashboardGesture = 'move' | 'resize';
export type DashboardAction = DashboardGesture | 'add' | 'remove';

export function isGapFill(value: unknown): value is DashboardGapFill {
  return (
    value === 'off' ||
    value === 'horizontal' ||
    value === 'vertical' ||
    value === 'both'
  );
}

function validFlags(item: DashboardWidget) {
  const booleanFlags = [
    item.locked,
    item.noMove,
    item.noResize,
    item.sizeToContent,
  ];
  return (
    booleanFlags.every(
      (flag) => flag === undefined || typeof flag === 'boolean',
    ) &&
    (item.gapFill === undefined || isGapFill(item.gapFill))
  );
}

export function dashboardOrder(a: DashboardWidget, b: DashboardWidget) {
  return a.y - b.y || a.x - b.x;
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
      !validFlags(item) ||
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

function settle<T extends DashboardWidget>(
  item: T,
  placed: T[],
  floating = false,
) {
  // Push through occupied rows, then stop directly above the first obstruction.
  let y = item.y;
  for (const other of [...placed].sort(dashboardOrder)) {
    if (intersects({ ...item, y }, other)) {
      y = other.y + other.height;
    }
  }
  if (floating) {
    return { ...item, y };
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
  const result = widgets.filter((item) => item.locked);
  for (const item of [...widgets].sort(dashboardOrder)) {
    if (!item.locked) {
      result.push(settle(item, result));
    }
  }
  return result.sort(dashboardOrder);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

export interface DashboardDelta {
  dx: number;
  dy: number;
  edge?: string;
  float?: boolean;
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

/** Place a new or edited rectangle, preserving stationary widgets first. */
export function place<T extends DashboardWidget>(
  widgets: readonly T[],
  target: T,
  floating = false,
  onBlocked?: DashboardDelta['onBlocked'],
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
  const placed = [...fixed, target];
  for (const other of ordered) {
    if (!other.locked) {
      placed.push(settle(other, placed, floating));
    }
  }
  return placed.sort(dashboardOrder);
}

function placeBelowCrossed<T extends DashboardWidget>(
  widgets: readonly T[],
  from: T,
  target: T,
  delta: DashboardDelta,
) {
  if (target.y <= from.y) {
    return;
  }
  const others = widgets.filter((widget) => widget.id !== from.id);
  const hitsLock = (box: DashboardWidget) =>
    others.some((widget) => widget.locked && intersects(widget, box));
  if (hitsLock(target)) {
    return;
  }
  let y = target.y;
  let changed = false;
  const lifted = others.map((widget) => {
    const crossed = widget.y > from.y && widget.y <= target.y;
    if (widget.locked || !crossed || !intersects(widget, target)) {
      return widget;
    }
    const candidate = { ...widget, y: from.y };
    // Promote only into free space in the row the dragged widget is vacating.
    const occupied = others.some(
      (other) => other !== widget && intersects(other, candidate),
    );
    if (occupied || !intersects(candidate, from)) {
      return widget;
    }
    changed = true;
    y = Math.max(y, candidate.y + candidate.height);
    return candidate;
  });
  const below = { ...target, y };
  if (changed && !hitsLock(below)) {
    return place(lifted, below, delta.float, delta.onBlocked);
  }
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
    delta.float ? Number.MAX_SAFE_INTEGER : Math.max(item.y, bottom),
  );
  const target =
    action === 'move' ? { ...item, x, y } : resizeWidget(item, delta, columns);
  if (sameBox(target, item)) {
    return widgets;
  }
  const swap = widgets.find((w) => sameBox(w, target));
  if (action === 'move' && swap && !swap.locked) {
    const moved = { ...swap, x: item.x, y: item.y };
    return [
      ...widgets.filter((w) => w.id !== item.id && w.id !== swap.id),
      moved,
      target,
    ].sort(dashboardOrder);
  }
  const reordered =
    action === 'move' && placeBelowCrossed(widgets, item, target, delta);
  return reordered || place(widgets, target, delta.float, delta.onBlocked);
}

/** A phone edits reading order while retaining each desktop span. */
export function changeStack<T extends DashboardWidget>(
  widgets: readonly T[],
  item: T,
  action: DashboardGesture,
  movement: Pick<DashboardDelta, 'dy' | 'float' | 'edge' | 'onBlocked'>,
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
  ordered.splice(index, 1);
  ordered.splice(destination, 0, item);
  let x = 0,
    y = 0,
    bottom = 0;
  const nextOrder = ordered.map((w) => {
    if (x + w.width > columns) {
      x = 0;
      y = bottom;
    }
    const next = { ...w, x, y };
    x += w.width;
    bottom = Math.max(bottom, y + w.height);
    return next;
  });
  const shiftedLock = nextOrder.some(
    (w, i) => w.locked && !sameBox(w, ordered[i]),
  );
  return shiftedLock ? widgets : nextOrder;
}
