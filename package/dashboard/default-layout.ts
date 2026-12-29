import { firstFreePosition, type WidgetRect } from './geometry';
import { isDashboardLayout, type DashboardWidget } from './layout';

/** Omit coordinates for the first available slot and size for a four-by-two span. */
export type WidgetGridItem = Omit<DashboardWidget, 'id' | keyof WidgetRect> &
  Partial<WidgetRect>;

type Draft = WidgetGridItem & Pick<DashboardWidget, 'id'>;

export function defaultSize(item: WidgetGridItem, columns: number) {
  const {
    x = 0,
    width = Math.max(
      item.minWidth ?? 1,
      Math.min(4, columns - x, item.maxWidth ?? columns),
    ),
    height = Math.max(item.minHeight ?? 1, Math.min(2, item.maxHeight ?? 2)),
  } = item;
  return { width, height };
}

function anchorCount(item: Draft) {
  return Number(item.x !== undefined) + Number(item.y !== undefined);
}

function hasGeometry<T extends Draft>(item: T): item is T & DashboardWidget {
  return [item.x, item.y, item.width, item.height].every(
    (part) => part !== undefined,
  );
}

export function resolveWidgetLayout<T extends Draft>(
  items: readonly T[],
  columns: number,
): readonly (T & DashboardWidget)[] {
  if (items.every(hasGeometry)) {
    return items;
  }
  const order = items.map((_, index) => index);
  order.sort((a, b) => anchorCount(items[b]) - anchorCount(items[a]));
  const placed: DashboardWidget[] = [];
  const layout: (T & DashboardWidget)[] = new Array(items.length);
  for (const index of order) {
    const item = items[index];
    const { x, y } = item;
    const size = defaultSize(item, columns);
    if (
      !isDashboardLayout([{ ...item, ...size, x: x ?? 0, y: y ?? 0 }], columns)
    ) {
      throw new RangeError('Invalid widget position or size');
    }
    const position = firstFreePosition(placed, { x, y, ...size }, columns);
    if (!position) {
      throw new RangeError(
        'No space for dashboard widget at the requested position',
      );
    }
    const widget = { ...item, ...size, ...position };
    placed.push(widget);
    layout[index] = widget;
  }
  return layout;
}
