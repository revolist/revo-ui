import { startDragSession } from '../behaviors/drag-session';
import {
  dashboardOrder,
  type DashboardWidget,
  type DashboardAction,
} from './layout';
import { paint, scrollParent, scrollEdge } from './presentation';
import type { DashboardLayoutOptions } from './controller';

interface Board extends Required<Omit<DashboardLayoutOptions, 'stackBelow'>> {
  host: HTMLElement;
  stacked: () => boolean;
}

export interface Handle {
  node: HTMLElement;
  control: HTMLElement;
  action: DashboardAction;
  item: DashboardWidget;
}

function stackDelta(
  widgets: readonly DashboardWidget[],
  item: DashboardWidget,
  rows: number,
) {
  const sorted = [...widgets].sort(dashboardOrder);
  let index = sorted.indexOf(item);
  const direction = Math.sign(rows);
  let distance = Math.abs(rows),
    count = 0;
  while (direction && sorted[index + direction]) {
    index += direction;
    const height = sorted[index].height;
    if (distance < height / 2) {
      break;
    }
    distance -= height;
    count += direction;
  }
  return count;
}

function positionWidget(
  node: HTMLElement,
  bounds: DOMRect,
  start: DOMRect,
  event: PointerEvent,
  last: PointerEvent,
) {
  node.style.translate = '';
  const rect = node.getBoundingClientRect();
  const left = Math.max(
    bounds.left,
    Math.min(
      bounds.right - rect.width,
      start.left + last.clientX - event.clientX,
    ),
  );
  const top = Math.max(bounds.top, start.top + last.clientY - event.clientY);
  node.style.translate = `${left - rect.left}px ${top - rect.top}px`;
}

function preview(
  board: Board,
  handle: Handle,
  event: PointerEvent,
  propose: Propose,
) {
  const { host, widgets, stacked, columns, rowHeight, gap } = board;
  const { node, action, item } = handle;
  const origin = host.getBoundingClientRect();
  const start = node.getBoundingClientRect();
  let previous = '';
  let next = widgets;
  return (last: PointerEvent) => {
    const bounds = host.getBoundingClientRect();
    const dx = last.clientX - event.clientX + origin.left - bounds.left;
    const dy = last.clientY - event.clientY + origin.top - bounds.top;
    const x = Math.round(dx / ((bounds.width + gap) / columns));
    const rows = dy / (rowHeight + gap);
    const y =
      stacked() && action === 'move'
        ? stackDelta(widgets, item, rows)
        : Math.round(rows);
    if (previous !== `${x}:${y}`) {
      previous = `${x}:${y}`;
      next = propose(handle, x, y);
      paint(host, next, stacked(), node);
      if (action === 'move') {
        host.dataset.rvPreview = '';
        host.style.setProperty('--rv-dashboard-column', node.style.gridColumn);
        host.style.setProperty('--rv-dashboard-row', node.style.gridRow);
      }
    }

    node.dataset.rvDragging = action;
    if (action === 'move') {
      positionWidget(node, bounds, start, event, last);
    }
    return next;
  };
}

type Propose = (
  handle: Handle,
  x: number,
  y: number,
) => readonly DashboardWidget[];

export function startWidgetDrag(
  board: Board,
  event: PointerEvent,
  handle: Handle,
  propose: Propose,
  release: () => void,
) {
  const { host, widgets, stacked, onChange } = board;
  const { node, action, item, control } = handle;
  const view = host.ownerDocument.defaultView!;
  control.focus({ preventScroll: true });
  control.setPointerCapture?.(event.pointerId);
  const parent = scrollParent(host);

  const show = preview(board, handle, event, propose);
  let next = widgets;
  let frame = 0;
  let last = event;
  function update() {
    next = show(last);
    if (scrollEdge(parent, last.clientY)) {
      frame = view.requestAnimationFrame(update);
    }
  }

  function finish(commit: boolean) {
    view.cancelAnimationFrame(frame);
    release();
    if (control.hasPointerCapture?.(event.pointerId)) {
      control.releasePointerCapture(event.pointerId);
    }
    delete node.dataset.rvDragging;
    delete host.dataset.rvPreview;
    host.style.removeProperty('--rv-dashboard-column');
    host.style.removeProperty('--rv-dashboard-row');
    node.style.translate = '';
    paint(host, widgets, stacked());
    if (commit && next !== widgets) {
      onChange([...next], item.id, action);
    }
  }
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
