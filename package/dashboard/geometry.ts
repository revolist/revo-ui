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

export function firstFreePosition(
  widgets: readonly WidgetRect[],
  item: Pick<WidgetRect, 'width' | 'height'> &
    Partial<Pick<WidgetRect, 'x' | 'y'>>,
  columns: number,
) {
  const rows =
    item.y === undefined
      ? [
          ...new Set([0, ...widgets.map((widget) => widget.y + widget.height)]),
        ].sort((a, b) => a - b)
      : [item.y];
  const lastColumn = item.x ?? columns - item.width;
  for (const y of rows) {
    for (let x = item.x ?? 0; x <= lastColumn; x++) {
      const box = { ...item, x, y };
      if (!widgets.some((widget) => intersects(box, widget))) {
        return { x, y };
      }
    }
  }
}
