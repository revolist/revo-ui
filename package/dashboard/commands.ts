import { intersects } from './geometry';
import {
  dashboardOrder,
  isDashboardLayout,
  type DashboardWidget,
} from './layout';

/** Check a candidate at its exact rectangle. A widget may retain its existing ID. */
export function canPlaceDashboardWidget(
  widgets: readonly DashboardWidget[],
  target: DashboardWidget,
  columns = 12,
) {
  return (
    isDashboardLayout([target], columns) &&
    !widgets.some(
      (widget) => widget.id !== target.id && intersects(widget, target),
    )
  );
}

/** Check replacement size requirements without changing the existing slot or its ID. */
export function canReplaceDashboardWidget(
  widgets: readonly DashboardWidget[],
  id: string,
  replacement: Pick<
    DashboardWidget,
    'minWidth' | 'minHeight' | 'maxWidth' | 'maxHeight'
  >,
  columns = 12,
) {
  const target = widgets.find((widget) => widget.id === id);
  return (
    !!target &&
    canPlaceDashboardWidget(
      widgets,
      {
        ...target,
        minWidth: replacement.minWidth,
        minHeight: replacement.minHeight,
        maxWidth: replacement.maxWidth,
        maxHeight: replacement.maxHeight,
      },
      columns,
    )
  );
}

/** Swap origins and preserve spans. Reject invalid or protected destinations atomically. */
export function swapDashboardWidgets<T extends DashboardWidget>(
  widgets: readonly T[],
  firstId: string,
  secondId: string,
  columns = 12,
): readonly T[] {
  const first = widgets.find((widget) => widget.id === firstId);
  const second = widgets.find((widget) => widget.id === secondId);
  if (
    !first ||
    !second ||
    first === second ||
    first.locked ||
    second.locked ||
    first.noMove ||
    second.noMove
  ) {
    return widgets;
  }
  const next = widgets.map((widget) => {
    if (widget === first) {
      return { ...widget, x: second.x, y: second.y };
    }
    if (widget === second) {
      return { ...widget, x: first.x, y: first.y };
    }
    return widget;
  });
  return isDashboardLayout(next, columns) ? next.sort(dashboardOrder) : widgets;
}

/** Translate a selection together. A blocked item leaves the entire selection unchanged. */
export function moveDashboardWidgets<T extends DashboardWidget>(
  widgets: readonly T[],
  ids: readonly string[],
  { dx, dy }: { dx: number; dy: number },
  columns = 12,
): readonly T[] {
  const selected = new Set(ids);
  if (
    !selected.size ||
    (!dx && !dy) ||
    !Number.isSafeInteger(dx) ||
    !Number.isSafeInteger(dy)
  ) {
    return widgets;
  }
  const moving = widgets.filter((widget) => selected.has(widget.id));
  if (
    moving.length !== selected.size ||
    moving.some((widget) => widget.locked || widget.noMove)
  ) {
    return widgets;
  }
  const next = widgets.map((widget) =>
    selected.has(widget.id)
      ? { ...widget, x: widget.x + dx, y: widget.y + dy }
      : widget,
  );
  return isDashboardLayout(next, columns) ? next.sort(dashboardOrder) : widgets;
}
