import { fitAnchor, reservations, allocateRow, fitRow } from './auto-placement';
import {
  automaticSize,
  firstFreePosition,
  type AutomaticWidgetSize,
  type WidgetRect,
} from './geometry';
import { fillAxes } from './gap-fill';
import { isDashboardLayout, type DashboardWidget } from './layout';

/** Omit coordinates for the first available slot and size for a four-by-two span. */
export type WidgetGridItem = Omit<DashboardWidget, 'id' | keyof WidgetRect> &
  Partial<WidgetRect>;

type Draft = WidgetGridItem & Pick<DashboardWidget, 'id'> & AutomaticWidgetSize;
type SizedLines = { columns: Set<number>; rows: Set<number> };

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

function placementPriority(item: Draft) {
  const anchors = Number(item.x !== undefined) + Number(item.y !== undefined);
  const sizes =
    Number(item.width !== undefined) + Number(item.height !== undefined);
  return anchors === 2 ? anchors * 3 + sizes : anchors * 3;
}

function hasGeometry<T extends Draft>(item: T): item is T & DashboardWidget {
  return [item.x, item.y, item.width, item.height].every(
    (part) => part !== undefined,
  );
}

function rememberSizedLines(lines: SizedLines, item: Draft) {
  const size = item[automaticSize];
  if (item.x !== undefined && item.width !== undefined && !size?.width) {
    lines.columns.add(item.x);
  }
  if (item.y !== undefined && item.height !== undefined && !size?.height) {
    lines.rows.add(item.y);
  }
}

function followsLine(
  automatic: boolean,
  fill: boolean,
  start: number | undefined,
  lines: ReadonlySet<number>,
) {
  return automatic && fill && start !== undefined && lines.has(start);
}

function alignedSize(
  item: Draft,
  size: Pick<WidgetRect, 'width' | 'height'>,
  lines: SizedLines,
  { x, y }: Partial<Pick<WidgetRect, 'x' | 'y'>>,
) {
  const auto = item[automaticSize];
  const fill = fillAxes(item.gapFill ?? 'off');
  if (item.locked || item.noResize || !auto) {
    return size;
  }
  const width = followsLine(auto.width, fill.horizontal, x, lines.columns);
  const height = followsLine(
    auto.height,
    fill.vertical && !item.sizeToContent,
    y,
    lines.rows,
  );
  return {
    width: width ? (item.minWidth ?? 1) : size.width,
    height: height ? (item.minHeight ?? 1) : size.height,
  };
}

function placeDraft<T extends Draft>(
  item: T,
  placed: readonly WidgetRect[],
  lines: SizedLines,
  columns: number,
) {
  const { x = 0, y = 0 } = item;
  let size = fitAnchor(
    item,
    alignedSize(item, defaultSize(item, columns), lines, item),
    placed,
  );
  if (!isDashboardLayout([{ ...item, ...size, x, y }], columns)) {
    throw new RangeError('Invalid widget position or size');
  }
  const anchors = { x: item.x, y: item.y };
  let position = firstFreePosition(placed, { ...anchors, ...size }, columns);
  if (!position && (item.width === undefined || item.height === undefined)) {
    size = {
      width: item.width ?? item.minWidth ?? 1,
      height: item.height ?? item.minHeight ?? 1,
    };
    position = firstFreePosition(placed, { ...anchors, ...size }, columns);
  }
  if (!position) {
    throw new RangeError(
      'No space for dashboard widget at the requested position',
    );
  }
  return { ...item, ...alignedSize(item, size, lines, position), ...position };
}

export function resolveWidgetLayout<T extends Draft>(
  items: readonly T[],
  columns: number,
): readonly (T & DashboardWidget)[] {
  if (items.every(hasGeometry)) {
    return items;
  }
  const order = items.map((_, index) => index);
  order.sort(
    (a, b) =>
      placementPriority(items[b]) - placementPriority(items[a]) ||
      (items[a].y ?? Infinity) - (items[b].y ?? Infinity),
  );
  const lines: SizedLines = { columns: new Set(), rows: new Set() };
  items.forEach((item) => rememberSizedLines(lines, item));
  const placed: DashboardWidget[] = [];
  const pending = reservations(items);
  const widths = new Map<number, number>();
  const allocated = new Set<number>();
  const layout: (T & DashboardWidget)[] = new Array(items.length);
  for (const index of order) {
    pending.delete(index);
    const item = items[index];
    if (
      item.y !== undefined &&
      item.x === undefined &&
      !allocated.has(item.y)
    ) {
      allocateRow(items, item.y, placed, columns, widths);
      allocated.add(item.y);
    }
    const width = widths.get(index);
    const draft =
      width === undefined
        ? item
        : { ...item, width: fitRow(item, width, placed, columns) };
    const occupied = pending.size ? [...placed, ...pending.values()] : placed;
    const widget = placeDraft(draft, occupied, lines, columns);
    placed.push(widget);
    rememberSizedLines(lines, widget);
    layout[index] = widget;
  }
  return layout;
}
