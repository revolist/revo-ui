import { startDragSession } from '../behaviors/drag-session';
import type { Board } from './drag';
import type { DashboardWidget } from './layout';
import { paint, scrollEdge, scrollParent, widgetNodes } from './presentation';

interface Session {
  release: () => void;
  update: (
    move: PointerEvent,
    mark: (item?: DashboardWidget) => void,
  ) => boolean;
  finish: (commit: boolean) => void;
}

function clearPreview(host: HTMLElement) {
  delete host.dataset.rvPlacing;
  delete host.dataset.rvPreview;
  delete host.dataset.rvSizePreview;
  delete host.dataset.rvTargetBlocked;
  delete host.dataset.rvPaletteDrag;
  host.style.removeProperty('--rv-dashboard-column');
  host.style.removeProperty('--rv-dashboard-row');
}

/** One capture and animation loop for internal and incoming widget drags. */
export function track<T extends DashboardWidget>(
  board: Board<T>,
  control: HTMLElement,
  event: PointerEvent,
  session: Session,
) {
  const { host, widgets, stacked } = board;
  const parent = scrollParent(host);
  const view = host.ownerDocument.defaultView!;
  let last = event;
  let frame = 0;
  let blocked: HTMLElement | undefined;
  function mark(item?: DashboardWidget) {
    blocked?.removeAttribute('data-rv-blocked');
    host.toggleAttribute('data-rv-target-blocked', Boolean(item));
    if (!item) {
      return;
    }
    blocked = widgetNodes(host).get(item.id);
    blocked?.setAttribute('data-rv-blocked', '');
  }
  function update() {
    if (session.update(last, mark) && scrollEdge(parent, last.clientY)) {
      frame = view.requestAnimationFrame(update);
    }
  }
  function finish(commit: boolean) {
    view.cancelAnimationFrame(frame);
    session.release();
    if (control.hasPointerCapture?.(event.pointerId)) {
      control.releasePointerCapture(event.pointerId);
    }
    blocked?.removeAttribute('data-rv-blocked');
    clearPreview(host);
    // Let controlled hosts capture the preview positions before restoring an unaccepted edit.
    try {
      session.finish(commit);
    } finally {
      if (!board.disposed) {
        paint(host, widgets, stacked());
      }
    }
  }
  control.focus({ preventScroll: true });
  control.setPointerCapture?.(event.pointerId);
  const stop = startDragSession(control, event, {
    onMove(move) {
      last = move;
      view.cancelAnimationFrame(frame);
      update();
    },
    onFinish: finish,
  });
  return () => {
    stop();
    finish(false);
  };
}
