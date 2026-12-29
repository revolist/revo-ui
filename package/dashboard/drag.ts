import { announceRejected } from './feedback';
import { track } from './session';
import {
  dashboardOrder,
  type DashboardWidget,
  type DashboardGesture,
  type DashboardDelta,
  compactDashboard,
} from './layout';
import { containsPoint, paint } from './presentation';
import type { DashboardLayoutOptions } from './controller';

export interface Board<
  T extends DashboardWidget,
> extends DashboardLayoutOptions<T> {
  host: HTMLElement;
  disposed?: boolean;
  savedWidgets: readonly T[];
  columns: number;
  gap: number;
  rowHeight: number;
  float: boolean;
  stacked: () => boolean;
  resize?: (item: T, delta: DashboardDelta) => WidgetProposal<T> | undefined;
}

export interface Handle<T extends DashboardWidget> {
  node: HTMLElement;
  control: HTMLElement;
  action: DashboardGesture;
  edge: string;
  item: T;
}

export interface WidgetProposal<T extends DashboardWidget> {
  widgets: readonly T[];
  commit: () => void;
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
  const top = Math.max(
    bounds.top - (node.parentElement?.scrollTop ?? 0),
    start.top + last.clientY - event.clientY,
  );
  node.style.translate = `${left - rect.left}px ${top - rect.top}px`;
}

function preview<T extends DashboardWidget>(
  board: Board<T>,
  handle: Handle<T>,
  event: PointerEvent,
  propose: Propose<T>,
) {
  const { host, widgets, stacked, columns, rowHeight, gap } = board;
  const { node, action, item } = handle;
  const origin = host.getBoundingClientRect();
  const start = node.getBoundingClientRect();
  const startX = event.clientX - origin.left + host.scrollLeft;
  const startY = event.clientY - origin.top + host.scrollTop;
  const memo = new Map<
    string,
    { next?: WidgetProposal<T>; blocker?: DashboardWidget }
  >();
  let previous = '';
  let next: WidgetProposal<T> | undefined;
  return (last: PointerEvent, mark: (item?: DashboardWidget) => void) => {
    const bounds = host.getBoundingClientRect();
    const dx = last.clientX - bounds.left + host.scrollLeft - startX;
    const dy = last.clientY - bounds.top + host.scrollTop - startY;
    const x = Math.round(dx / ((bounds.width + gap) / columns));
    const rows = dy / (rowHeight + gap);
    const y =
      stacked() && action === 'move'
        ? stackDelta(widgets, item, rows)
        : Math.round(rows);
    const key = `${x}:${y}`;
    if (
      previous !== key ||
      (action === 'move' && !host.hasAttribute('data-rv-preview'))
    ) {
      previous = key;
      const frame = dragFrame(memo, key, () => {
        let blocker: DashboardWidget | undefined;
        const next = propose(handle, x, y, (item) => {
          blocker = item;
        });
        return { next, blocker };
      });
      mark(frame.blocker);
      next = frame.next;
      showFrame(board, handle, next?.widgets ?? widgets);
    }

    node.dataset.rvDragging = action;
    if (action === 'move') {
      positionWidget(node, bounds, start, event, last);
    }
    return next;
  };
}

function dragFrame<T>(memo: Map<string, T>, key: string, create: () => T) {
  const cached = memo.get(key);
  if (cached !== undefined) {
    return cached;
  }
  // Bound memory during long drags while allowing nearby positions to be revisited.
  if (memo.size >= 24) {
    memo.delete(memo.keys().next().value!);
  }
  const frame = create();
  memo.set(key, frame);
  return frame;
}

function showFrame<T extends DashboardWidget>(
  board: Board<T>,
  { node, action, item }: Handle<T>,
  widgets: readonly T[],
) {
  const stack = board.stacked();
  paint(board.host, widgets, stack, node);
  const { host } = board;
  host.style.setProperty('--rv-dashboard-column', node.style.gridColumn);
  host.style.setProperty('--rv-dashboard-row', node.style.gridRow);
  if (action === 'resize') {
    const box = widgets.find((widget) => widget.id === item.id)!;
    const label =
      board.formatSize?.(box, stack) ??
      (stack ? `${box.height} rows` : `${box.width} × ${box.height}`);
    node.dataset.rvSize = label;
    host.dataset.rvSizePreview = label;
  } else {
    host.dataset.rvPreview = '';
  }
}

type Propose<T extends DashboardWidget> = (
  handle: Handle<T>,
  x: number,
  y: number,
  mark: (widget: DashboardWidget) => void,
) => WidgetProposal<T> | undefined;

function clearDrag(node: HTMLElement, target?: HTMLElement) {
  target?.removeAttribute('data-rv-hover');
  node.removeAttribute('data-rv-removing');
  delete node.dataset.rvSize;
  delete node.dataset.rvDragging;
  node.style.translate = '';
}

export function startWidgetDrag<T extends DashboardWidget>(
  board: Board<T>,
  event: PointerEvent,
  handle: Handle<T>,
  propose: Propose<T>,
  release: () => void,
) {
  const { host, widgets, stacked, onChange } = board;
  const { node, action, item, control } = handle;
  const show = preview(board, handle, event, propose);
  const target = action === 'move' ? board.removeTarget : undefined;
  let next: WidgetProposal<T> | undefined;
  let blocker: DashboardWidget | undefined;
  let moved = false;
  return track(board, control, event, {
    release,
    update(last, mark) {
      moved = true;
      host.dataset.rvPlacing = action;
      const removing = target && containsPoint(target, last);
      target?.toggleAttribute('data-rv-hover', !!removing);
      node.toggleAttribute('data-rv-removing', !!removing);
      if (removing) {
        mark();
        delete host.dataset.rvPreview;
        paint(host, widgets, stacked());
        node.style.translate = '';
        return false;
      }
      next = show(last, (item) => {
        blocker = item;
        mark(item);
      });
      return true;
    },
    finish(commit) {
      const removing = target?.hasAttribute('data-rv-hover');
      clearDrag(node, target);
      if (commit && removing) {
        const remaining = widgets.filter((w) => w.id !== item.id);
        onChange(
          board.float ? remaining : compactDashboard(remaining),
          item.id,
          'remove',
        );
      } else if (commit && next) {
        next.commit();
      } else if (commit) {
        announceRejected(board, action, item.id, blocker);
      } else if (moved && !board.disposed) {
        board.announce?.({
          status: 'cancelled',
          action,
          id: item.id,
          displaced: [],
        });
      }
    },
  });
}
