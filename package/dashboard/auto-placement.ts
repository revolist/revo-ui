import { intersects, type WidgetRect } from './geometry';
import type { WidgetGridItem } from './default-layout';

function minimum(item: WidgetGridItem) {
  return {
    width: item.width ?? item.minWidth ?? 1,
    height: item.height ?? item.minHeight ?? 1,
  };
}

/** Reserve each anchored minimum before any flexible neighbor claims its cells. */
export function reservations(items: readonly WidgetGridItem[]) {
  const anchors = new Map<number, WidgetRect>();
  items.forEach((item, index) => {
    const { x, y } = item;
    if (x !== undefined && y !== undefined) {
      anchors.set(index, { x, y, ...minimum(item) });
    }
  });
  return anchors;
}

/** Allocate a requested row after earlier rows and fixed anchors have been placed. */
export function allocateRow(
  items: readonly WidgetGridItem[],
  y: number,
  placed: readonly WidgetRect[],
  columns: number,
  widths: Map<number, number>,
) {
  const row = items.flatMap((item, index) =>
    item.y === y && item.x === undefined ? [index] : [],
  );
  const occupied = placed.filter((box) => box.y <= y && box.y + box.height > y);
  const available = occupied.reduce((room, box) => room - box.width, columns);
  distribute(row, items, available, widths);
}

/** Fragmented rows may have enough cells in total but no single gap as wide as the share. */
export function fitRow(
  item: WidgetGridItem,
  width: number,
  placed: readonly WidgetRect[],
  columns: number,
) {
  const min = item.minWidth ?? 1;
  let start = 0;
  let largest = 0;
  const y = item.y!;
  const height = minimum(item).height;
  const blockers = placed
    .filter((box) => box.y < y + height && box.y + box.height > y)
    .sort((a, b) => a.x - b.x);
  for (const box of blockers) {
    largest = Math.max(largest, box.x - start);
    start = Math.max(start, box.x + box.width);
  }
  return Math.max(min, Math.min(width, Math.max(largest, columns - start)));
}

function distribute(
  row: number[],
  items: readonly WidgetGridItem[],
  columns: number,
  widths: Map<number, number>,
) {
  let room = columns;
  const flexible = new Set<number>();
  for (const index of row) {
    const item = items[index];
    const width = minimum(item).width;
    room -= width;
    if (item.width === undefined) {
      widths.set(index, width);
      flexible.add(index);
    }
  }
  while (room > 0 && flexible.size) {
    const share = Math.max(1, Math.floor(room / flexible.size));
    for (const index of flexible) {
      const width = widths.get(index)!;
      const limit = items[index].maxWidth ?? columns;
      const extra = Math.min(share, room, limit - width);
      widths.set(index, width + extra);
      room -= extra;
      if (width + extra >= limit) {
        flexible.delete(index);
      }
    }
  }
}

export function fitAnchor(
  item: WidgetGridItem,
  size: Pick<WidgetRect, 'width' | 'height'>,
  occupied: readonly WidgetRect[],
) {
  const { x, y } = item;
  if (x === undefined || y === undefined) {
    return size;
  }
  const box = { x, y, ...size };
  const min = minimum(item);
  for (const other of occupied) {
    if (!intersects(box, other)) {
      continue;
    }
    if (other.x >= x + min.width) {
      box.width = other.x - x;
    } else if (other.y >= y + min.height) {
      box.height = other.y - y;
    }
  }
  return { width: box.width, height: box.height };
}
