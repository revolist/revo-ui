export interface WidgetRect {
  /** Zero-based column. */
  x: number;
  /** Zero-based row. */
  y: number;
  /** Width in columns. */
  width: number;
  /** Height in rows. */
  height: number;
}

export function intersects(a: WidgetRect, b: WidgetRect) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

type Slot = Pick<WidgetRect, 'width' | 'height'> &
  Partial<Pick<WidgetRect, 'x' | 'y'>>;

function firstRow(ordered: readonly WidgetRect[], item: Slot, x: number) {
  let y = item.y ?? 0;
  const right = x + item.width;
  for (const other of ordered) {
    if (other.y >= y + item.height) {
      break;
    }
    const below = other.y + other.height;
    if (below <= y || x >= other.x + other.width || other.x >= right) {
      continue;
    }
    if (item.y !== undefined) {
      return undefined;
    }
    y = below;
  }
  return Number.isSafeInteger(y + item.height) ? y : undefined;
}

export function firstFreePosition(
  widgets: readonly WidgetRect[],
  item: Slot,
  columns: number,
) {
  const ordered = [...widgets].sort((a, b) => a.y - b.y);
  const lastColumn = columns - item.width;
  // A first fit starts at the left edge or immediately after an obstacle.
  // Using only those columns keeps the search sparse even for very wide grids.
  const candidates =
    item.x === undefined
      ? [
          ...new Set([0, ...widgets.map((widget) => widget.x + widget.width)]),
        ].sort((a, b) => a - b)
      : [item.x];
  let best: { x: number; y: number } | undefined;
  for (const x of candidates) {
    if (x > lastColumn) {
      break;
    }
    const y = firstRow(ordered, item, x);
    if (y === undefined) {
      continue;
    }
    if (best === undefined || y < best.y) {
      best = { x, y };
    }
    if (y === (item.y ?? 0)) {
      break;
    }
  }
  return best;
}

export function changedSize(before: WidgetRect, after: WidgetRect) {
  return {
    horizontal: before.x !== after.x || before.width !== after.width,
    vertical: before.y !== after.y || before.height !== after.height,
  };
}

export const automaticSize = Symbol('automatic widget size');

export interface AutomaticWidgetSize {
  [automaticSize]?: { width: boolean; height: boolean };
}

export function markManualSize<T extends WidgetRect>(
  item: T,
  horizontal: boolean,
  vertical: boolean,
): T {
  const size = (item as AutomaticWidgetSize)[automaticSize];
  if (!size) {
    return item;
  }
  return {
    ...item,
    [automaticSize]: {
      width: size.width && !horizontal,
      height: size.height && !vertical,
    },
  };
}
