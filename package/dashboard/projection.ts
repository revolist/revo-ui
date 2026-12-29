import { contentSizing, keepManualHeights } from './content-size';
import type { Board } from './drag';
import { fillAxes, fillGaps, fillMode, keepManualSpans } from './gap-fill';
import {
  place,
  resizeWidget,
  type DashboardDelta,
  type DashboardGapFill,
  type DashboardWidget,
} from './layout';
import { paint } from './presentation';
import { changedSize, markManualSize } from './geometry';

function resizeTarget<T extends DashboardWidget>(
  manual: T,
  visible: T,
  delta: DashboardDelta,
  columns: number,
  mode: DashboardGapFill,
): T | undefined {
  const box = resizeWidget(visible, delta, columns);
  const { horizontal, vertical } = changedSize(visible, box);
  if (!horizontal && !vertical) {
    return;
  }
  const fill = fillAxes(manual.gapFill ?? mode);
  const remaining = fillMode(
    fill.horizontal && !horizontal,
    fill.vertical && !vertical,
  );
  const effective = manual.gapFill ?? mode;
  const gapFill = remaining === effective ? manual.gapFill : remaining;
  // Edited edges use the visible box. Peers and the other axis keep their saved spans.
  return markManualSize(
    {
      ...manual,
      ...(horizontal && { x: box.x, width: box.width }),
      ...(vertical && { y: box.y, height: box.height }),
      gapFill,
    },
    horizontal,
    vertical,
  );
}

export function layoutPainter<T extends DashboardWidget>(board: Board<T>) {
  const { host, widgets: manual, stacked, onChange, columns } = board;
  const mode = board.gapFill ?? 'off';
  const expanded = fillGaps(manual, mode, columns);
  const sizing = contentSizing(board);
  let base = manual;

  function project(layout: readonly T[], stack: boolean) {
    return sizing.active ? sizing.fit(layout, stack) : layout;
  }

  if (expanded !== manual) {
    board.resize = (visible, delta) => {
      const current = manual.find((item) => item.id === visible.id)!;
      const target = resizeTarget(current, visible, delta, columns, mode);
      if (!target) {
        return;
      }
      const edited = place(manual, target, delta.float, delta.onBlocked);
      if (edited === manual) {
        return;
      }
      const stack = stacked();
      const filled = stack ? edited : fillGaps(edited, mode, columns);
      return {
        widgets: project(filled, stack),
        commit: () => onChange([...edited], visible.id, 'resize'),
      };
    };
  }

  board.onChange = (next, id, action) => {
    const resizedId = action === 'resize' ? id : undefined;
    const spans = keepManualSpans(manual, base, next, resizedId);
    onChange(
      sizing.active ? keepManualHeights(manual, spans, resizedId) : spans,
      id,
      action,
    );
  };

  return {
    paintLayout() {
      const stack = stacked();
      base = stack ? manual : expanded;
      paint(host, base, stack);
      board.widgets = project(base, stack);
      if (base !== board.widgets) {
        paint(host, board.widgets, stack);
      }
    },
    observe: sizing.observe,
  };
}
