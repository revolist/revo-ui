import {
  dashboardOrder,
  type DashboardGapFill,
  type DashboardWidget,
} from './layout';

import { automaticSize, type AutomaticWidgetSize } from './geometry';

const horizontal = {
  start: 'x',
  span: 'width',
  max: 'maxWidth',
  cross: 'y',
  depth: 'height',
} as const;
const vertical = {
  start: 'y',
  span: 'height',
  max: 'maxHeight',
  cross: 'x',
  depth: 'width',
} as const;
type Axis = typeof horizontal | typeof vertical;

export function fillAxes(mode: DashboardGapFill) {
  return {
    horizontal: mode === 'horizontal' || mode === 'both',
    vertical: mode === 'vertical' || mode === 'both',
  };
}

export function fillMode(
  horizontal: boolean,
  vertical: boolean,
): DashboardGapFill {
  if (horizontal) {
    return vertical ? 'both' : 'horizontal';
  }
  return vertical ? 'vertical' : 'off';
}

export function cornerResizeOnly(
  item: DashboardWidget,
  mode: DashboardGapFill = 'off',
) {
  return mode !== 'off' || (item.gapFill ?? 'off') !== 'off';
}

function axisLimits(
  item: DashboardWidget,
  widgets: readonly DashboardWidget[],
  axis: Axis,
  boundary: number,
) {
  const { start, span, cross, depth } = axis;
  let lower = 0;
  let upper = boundary;
  for (const other of widgets) {
    if (
      item[cross] < other[cross] + other[depth] &&
      other[cross] < item[cross] + item[depth]
    ) {
      if (other[start] + other[span] <= item[start]) {
        lower = Math.max(lower, other[start] + other[span]);
      }
      if (other[start] >= item[start] + item[span]) {
        upper = Math.min(upper, other[start]);
      }
    }
  }
  return { lower, upper };
}

function stretch<T extends DashboardWidget>(
  item: T,
  axis: Axis,
  { lower, upper }: ReturnType<typeof axisLimits>,
  towardEnd: boolean,
): T {
  const { start, span, max } = axis;
  const room = towardEnd
    ? upper - item[start] - item[span]
    : item[start] - lower;
  const extra = Math.min(room, (item[max] ?? Infinity) - item[span]);
  if (!extra) {
    return item;
  }
  return {
    ...item,
    [start]: towardEnd ? item[start] : item[start] - extra,
    [span]: item[span] + extra,
  };
}

function canStretch(
  item: DashboardWidget,
  mode: DashboardGapFill,
  direction: 'horizontal' | 'vertical',
) {
  const fill = item.gapFill ?? mode;
  const span = direction === 'horizontal' ? 'width' : 'height';
  if (
    (item.pinnedAxis === 'both' || item.pinnedAxis === span) &&
    !hasAutomaticSpan(item, direction === 'horizontal' ? horizontal : vertical)
  ) {
    return false;
  }
  return (
    !item.locked && !item.noResize && (fill === direction || fill === 'both')
  );
}

function hasAutomaticSpan(item: DashboardWidget, axis: Axis) {
  if (axis.span === 'height' && item.sizeToContent) {
    return false;
  }
  return (item as AutomaticWidgetSize)[automaticSize]?.[axis.span];
}

function matchPeers<T extends DashboardWidget>(
  widgets: T[],
  axis: Axis,
  followers: ReadonlySet<string>,
  boundary: number,
) {
  const { start, span, max } = axis;
  const ends = new Map<number, number>();
  for (const widget of widgets) {
    if (!followers.has(widget.id)) {
      const end = widget[start] + widget[span];
      ends.set(widget[start], Math.max(end, ends.get(widget[start]) ?? 0));
    }
  }
  for (const [index, widget] of widgets.entries()) {
    if (!followers.has(widget.id)) {
      continue;
    }
    const { upper } = axisLimits(widget, widgets, axis, boundary);
    const end = Math.min(ends.get(widget[start])!, upper);
    const size = Math.max(
      widget[span],
      Math.min(end - widget[start], widget[max] ?? Infinity),
    );
    widgets[index] = { ...widget, [span]: size };
  }
}

function stretchAxis<T extends DashboardWidget>(
  widgets: T[],
  mode: DashboardGapFill,
  direction: 'horizontal' | 'vertical',
  boundary: number,
) {
  const axis = direction === 'horizontal' ? horizontal : vertical;
  const manualLines = new Set(
    widgets
      .filter((item) => !hasAutomaticSpan(item, axis))
      .map((item) => item[axis.start]),
  );
  const followers = new Set(
    widgets
      .filter(
        (item) =>
          manualLines.has(item[axis.start]) &&
          hasAutomaticSpan(item, axis) &&
          canStretch(item, mode, direction),
      )
      .map((item) => item.id),
  );
  const indices = widgets.map((_, index) => index);
  // Leading widgets claim trailing space first. Automatic peers share the
  // resulting edge before neighbors can stretch back into the remaining room.
  indices.sort((a, b) => widgets[a][axis.start] - widgets[b][axis.start]);
  for (const towardEnd of [true, false]) {
    for (const index of indices) {
      const item = widgets[index];
      if (!followers.has(item.id) && canStretch(item, mode, direction)) {
        const limits = axisLimits(item, widgets, axis, boundary);
        widgets[index] = stretch(item, axis, limits, towardEnd);
      }
    }
    if (towardEnd && followers.size) {
      matchPeers(widgets, axis, followers, boundary);
    }
    indices.reverse();
  }
}

export function fillGaps<T extends DashboardWidget>(
  widgets: readonly T[],
  mode: DashboardGapFill,
  columns: number,
) {
  if (
    mode === 'off' &&
    widgets.every((item) => !item.gapFill || item.gapFill === 'off')
  ) {
    return widgets;
  }
  const expanded = [...widgets].sort(dashboardOrder);
  const bottom = expanded.reduce(
    (end, item) => Math.max(end, item.y + item.height),
    0,
  );
  stretchAxis(expanded, mode, 'horizontal', columns);
  stretchAxis(expanded, mode, 'vertical', bottom);
  return expanded.sort(dashboardOrder);
}

/** Remove automatic padding from edits while keeping each manual box inside its displayed box. */
export function keepManualSpans<T extends DashboardWidget>(
  manual: readonly T[],
  display: readonly T[],
  next: T[],
  resizedId?: string,
) {
  if (manual === display) {
    return next;
  }
  const original = new Map(manual.map((item) => [item.id, item]));
  const shown = new Map(display.map((item) => [item.id, item]));
  return next
    .map((item) => {
      const base = original.get(item.id);
      const rendered = shown.get(item.id);
      if (!base || !rendered || item.id === resizedId || base === rendered) {
        return item;
      }
      return {
        ...item,
        x: item.x + base.x - rendered.x,
        y: item.y + base.y - rendered.y,
        width: base.width,
        height: base.height,
      };
    })
    .sort(dashboardOrder);
}
