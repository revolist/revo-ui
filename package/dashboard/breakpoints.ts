import { isDashboardLayout, type DashboardWidget } from './layout';

export interface DashboardBreakpoint<
  T extends DashboardWidget = DashboardWidget,
> {
  /** Stable name passed to onChange while this layout is active. */
  id: string;
  /** Match when the dashboard container is narrower than this width in pixels. */
  maxWidth: number;
  /** Stacked widgets fill the row. Grid widgets use their saved spans. */
  mode?: 'stack' | 'grid';
  /** Defaults to the dashboard's columns. */
  columns?: number;
  rowHeight?: number;
  gap?: number;
  /** Optional arrangement of the same widget IDs for this breakpoint. */
  widgets?: readonly T[];
}

function validBreakpoint(point: DashboardBreakpoint, columns: number) {
  const { maxWidth, mode, rowHeight = 72, gap = 12 } = point;
  return (
    !!point.id &&
    [maxWidth, rowHeight, gap].every(Number.isFinite) &&
    maxWidth > 0 &&
    rowHeight > 0 &&
    gap >= 0 &&
    (mode === undefined || mode === 'stack' || mode === 'grid') &&
    Number.isSafeInteger(columns) &&
    columns > 0
  );
}

export function prepareBreakpoints<T extends DashboardWidget>(
  breakpoints: readonly DashboardBreakpoint<T>[],
  widgets: readonly T[],
  columns: number,
) {
  const ids = new Set<string>();
  const widths = new Set<number>();
  const widgetIds = new Set(widgets.map((widget) => widget.id));
  for (const point of breakpoints) {
    const layout = point.widgets ?? widgets;
    if (
      !validBreakpoint(point, point.columns ?? columns) ||
      ids.has(point.id) ||
      widths.has(point.maxWidth) ||
      !isDashboardLayout(layout, point.columns ?? columns) ||
      layout.length !== widgets.length ||
      layout.some((widget) => !widgetIds.has(widget.id))
    ) {
      throw new RangeError('Invalid dashboard breakpoint');
    }
    ids.add(point.id);
    widths.add(point.maxWidth);
  }
  return [...breakpoints].sort((a, b) => a.maxWidth - b.maxWidth);
}
