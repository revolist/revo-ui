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

/** Share an explicitly requested row, redistributing surplus from capped cards. */
export function rowWidths(items: readonly WidgetGridItem[], columns: number) {
  const rows = new Map<number, number[]>();
  items.forEach(({ y }, index) => {
    if (y === undefined) {
      return;
    }
    const row = rows.get(y) ?? [];
    row.push(index);
    rows.set(y, row);
  });
  const widths = new Map<number, number>();
  for (const row of rows.values()) {
    if (row.some((index) => items[index].x !== undefined)) {
      continue;
    }
    distribute(row, items, columns, widths);
  }
  return widths;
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
