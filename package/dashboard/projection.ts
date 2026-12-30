import { announceChange } from './feedback';
import { contentSizing, keepManualHeights } from './content-size';
import type { Board } from './drag';
import {
  cornerResizeOnly,
  fillAxes,
  fillGaps,
  keepManualSpans,
} from './gap-fill';
import {
  placeCandidate,
  resizeWidget,
  type DashboardDelta,
  type DashboardGapFill,
  type DashboardWidget,
} from './layout';
import { paint } from './presentation';
import { changedSize, markManualSize } from './geometry';

function anchoredResize<T extends DashboardWidget>(
  manual: T,
  requested: T,
  delta: DashboardDelta,
  columns: number,
  { horizontal, vertical }: ReturnType<typeof changedSize>,
) {
  const dx = horizontal
    ? requested.x + requested.width - (manual.x + manual.width)
    : 0;
  const dy = vertical
    ? requested.y + requested.height - (manual.y + manual.height)
    : 0;
  return resizeWidget(manual, { ...delta, dx, dy }, columns);
}

function resizePin(
  manual: DashboardWidget,
  mode: DashboardGapFill,
  axes: ReturnType<typeof changedSize>,
): DashboardWidget['pinnedAxis'] {
  const fill = fillAxes(manual.gapFill ?? mode);
  const pin = manual.pinnedAxis;
  const width =
    pin === 'width' || pin === 'both' || (fill.horizontal && axes.horizontal);
  const height =
    pin === 'height' || pin === 'both' || (fill.vertical && axes.vertical);
  if (width) {
    return height ? 'both' : 'width';
  }
  return height ? 'height' : undefined;
}

function resizeTarget<T extends DashboardWidget>(
  manual: T,
  visible: T,
  delta: DashboardDelta,
  columns: number,
  mode: DashboardGapFill,
): T | undefined {
  const requested = resizeWidget(visible, delta, columns);
  const axes = changedSize(visible, requested);
  const { horizontal, vertical } = axes;
  if (!horizontal && !vertical) {
    return;
  }
  const box = cornerResizeOnly(manual, mode)
    ? anchoredResize(manual, requested, delta, columns, axes)
    : requested;
  const pinnedAxis = resizePin(manual, mode, axes);
  // In fill mode the corner sets spans without moving the saved origin.
  return markManualSize(
    {
      ...manual,
      ...(horizontal && { x: box.x, width: box.width }),
      ...(vertical && { y: box.y, height: box.height }),
      ...(pinnedAxis && { pinnedAxis }),
    },
    horizontal,
    vertical,
  );
}

function commitResize<T extends DashboardWidget>(
  board: Board<T>,
  onChange: Board<T>['onChange'],
  edited: readonly T[],
  shown: readonly T[],
  id: string,
) {
  announceChange(board, shown, id, 'resize');
  onChange([...edited], id, 'resize');
}

export function layoutPainter<T extends DashboardWidget>(board: Board<T>) {
  const { host, widgets: manual, stacked, onChange, columns } = board;
  const mode = board.gapFill ?? 'off';
  const expanded = fillGaps(manual, mode, columns);
  const sizing = contentSizing(board);
  let base = manual;

  const fit = (layout: readonly T[], stack: boolean) =>
    sizing.active ? sizing.fit(layout, stack) : layout;
  const project = (layout: readonly T[], stack = stacked()) =>
    fit(stack ? layout : fillGaps(layout, mode, columns), stack);

  if (expanded !== manual || sizing.active) {
    board.resize = (visible, delta) => {
      const current = manual.find((item) => item.id === visible.id)!;
      // Content can temporarily push a lower card down. Only the user's edge delta belongs in its saved span.
      const projected = base.find((item) => item.id === visible.id)!;
      const target = resizeTarget(
        current,
        { ...visible, y: projected.y },
        delta,
        columns,
        mode,
      );
      if (!target) {
        return;
      }
      const edited = placeCandidate(manual, target, columns, 'resize', delta);
      if (edited === manual) {
        return;
      }
      const shown = project(edited);
      return {
        widgets: shown,
        commit: () => commitResize(board, onChange, edited, shown, visible.id),
      };
    };
  }

  board.onChange = (next, id, action) => {
    const resizedId = action === 'resize' ? id : undefined;
    const spans = keepManualSpans(manual, base, next, resizedId);
    const edited = sizing.active
      ? keepManualHeights(manual, spans, resizedId)
      : spans;
    if (board.announce) {
      announceChange(board, project(edited), id, action);
    }
    onChange(edited, id, action);
  };

  return {
    paintLayout() {
      const stack = stacked();
      base = stack ? manual : expanded;
      paint(host, base, stack);
      board.widgets = fit(base, stack);
      if (base !== board.widgets) {
        paint(host, board.widgets, stack);
      }
    },
    observe: sizing.observe,
  };
}
