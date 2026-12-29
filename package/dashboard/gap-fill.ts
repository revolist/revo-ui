import {
  dashboardOrder,
  type DashboardGapFill,
  type DashboardWidget,
} from './layout';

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

function stretchAxis<T extends DashboardWidget>(
  widgets: T[],
  mode: DashboardGapFill,
  direction: 'horizontal' | 'vertical',
  boundary: number,
) {
  const axis = direction === 'horizontal' ? horizontal : vertical;
  const indices = widgets.map((_, index) => index);
  // Leading widgets claim trailing space first. The reverse pass fills any
  // space left before the first widget in a row or column.
  indices.sort((a, b) => widgets[a][axis.start] - widgets[b][axis.start]);
  for (const towardEnd of [true, false]) {
    for (const index of indices) {
      const item = widgets[index];
      const fill = item.gapFill ?? mode;
      if (
        !item.locked &&
        !item.noResize &&
        (fill === direction || fill === 'both')
      ) {
        const limits = axisLimits(item, widgets, axis, boundary);
        widgets[index] = stretch(item, axis, limits, towardEnd);
      }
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
