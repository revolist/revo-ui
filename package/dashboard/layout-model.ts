import { intersects, type WidgetRect } from './geometry';
import { isResizeEdge, type DashboardResizeEdge } from './policies';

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
  /** Edges allowed on host-rendered resize handles. */
  resizeHandles?: readonly DashboardResizeEdge[];
  /** Grow to fit the natural height of the widget’s data-rv-content element. */
  sizeToContent?: boolean;
  /** Override the dashboard gap-fill mode for this widget. */
  gapFill?: DashboardGapFill;
  /** Keep a resized span while the other axis follows the board's fill setting. */
  pinnedAxis?: 'width' | 'height' | 'both';
}

export type DashboardGesture = 'move' | 'resize';
export type DashboardAction = DashboardGesture | 'add' | 'remove' | 'replace';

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
    (item.pinnedAxis === undefined ||
      item.pinnedAxis === 'width' ||
      item.pinnedAxis === 'height' ||
      item.pinnedAxis === 'both') &&
    (item.gapFill === undefined || isGapFill(item.gapFill)) &&
    (item.resizeHandles === undefined ||
      (Array.isArray(item.resizeHandles) &&
        item.resizeHandles.every(isResizeEdge)))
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

export function fits(item: DashboardWidget, columns: number) {
  return (
    validRange(item.width, item.minWidth, item.maxWidth) &&
    validRange(item.height, item.minHeight, item.maxHeight) &&
    Number.isSafeInteger(item.x) &&
    item.x >= 0 &&
    item.x + item.width <= columns &&
    Number.isSafeInteger(item.y) &&
    item.y >= 0 &&
    Number.isSafeInteger(item.y + item.height)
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
  const ids = new Set<string>();
  for (const item of widgets) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !item.id ||
      !validFlags(item) ||
      !fits(item, columns) ||
      ids.has(item.id)
    ) {
      return false;
    }
    ids.add(item.id);
  }
  return !hasOverlap(widgets);
}

function hasOverlap(widgets: readonly DashboardWidget[]) {
  // A sparse board has few active rectangles for any row. Discard boxes as the sweep advances.
  let active: DashboardWidget[] = [];
  for (const item of [...widgets].sort(dashboardOrder)) {
    active = active.filter((other) => other.y + other.height > item.y);
    if (active.some((other) => intersects(other, item))) {
      return true;
    }
    active.push(item);
  }
  return false;
}
