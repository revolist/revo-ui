import { track } from './session';
import { isDashboardLayout, place, type DashboardWidget } from './layout';
import { paint } from './presentation';
import type { Board } from './drag';

export interface DashboardPalette {
  /** Container with focusable data-rv-add="type" controls. */
  element: HTMLElement;
  /** Create a unique instance for each drag. Return nothing to reject it. */
  create: (type: string) => Omit<DashboardWidget, 'x' | 'y'> | undefined;
}

export function containsPoint(el: Element, event: PointerEvent) {
  const { clientX, clientY } = event;
  const bounds = el.getBoundingClientRect();
  return (
    clientX >= bounds.left &&
    clientX <= bounds.right &&
    clientY >= bounds.top &&
    clientY <= bounds.bottom
  );
}

function locate(board: Board, event: PointerEvent, item: DashboardWidget) {
  const { host, gap, rowHeight, columns } = board;
  const bounds = host.getBoundingClientRect();
  const rtl =
    host.ownerDocument.defaultView!.getComputedStyle(host).direction === 'rtl';
  const offset = rtl
    ? bounds.right - event.clientX
    : event.clientX - bounds.left;
  const top = event.clientY - bounds.top;
  if (
    offset < 0 ||
    offset > bounds.width ||
    top < 0 ||
    top > bounds.height + rowHeight + gap
  ) {
    return;
  }
  const position = ((offset + gap / 2) * columns) / (bounds.width + gap);
  const x = Math.max(
    0,
    Math.min(columns - item.width, Math.round(position - item.width / 2)),
  );
  const lastRow = Math.max(0, ...board.widgets.map((w) => w.y + w.height));
  const y = Math.min(
    lastRow,
    Math.max(
      0,
      Math.round((top + gap / 2) / (rowHeight + gap) - item.height / 2),
    ),
  );
  return { ...item, x, y };
}

function preview(board: Board, item: DashboardWidget) {
  const { host, widgets } = board;
  let previous: DashboardWidget | undefined;
  let next = widgets;
  return (event: PointerEvent, mark: (item?: DashboardWidget) => void) => {
    const target = locate(board, event, item);
    if (target?.x === previous?.x && target?.y === previous?.y) {
      return next;
    }
    previous = target;
    mark();
    next = target ? place(widgets, target, board.float, mark) : widgets;
    paint(host, next, false);
    if (!target || next === widgets) {
      delete host.dataset.rvPreview;
      return next;
    }
    host.dataset.rvPreview = 'add';
    host.style.setProperty(
      '--rv-dashboard-column',
      `${target.x + 1} / span ${target.width}`,
    );
    host.style.setProperty(
      '--rv-dashboard-row',
      `${target.y + 1} / span ${target.height}`,
    );
    return next;
  };
}

function suppressClick(source: HTMLElement) {
  const swallow = (e: MouseEvent) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  source.addEventListener('click', swallow, true);
  source.ownerDocument.defaultView!.setTimeout(
    () => source.removeEventListener('click', swallow, true),
    0,
  );
}

export function dragFromPalette(
  board: Board,
  event: PointerEvent,
  { source, item }: { source: HTMLElement; item: DashboardWidget },
  release: () => void,
) {
  const { host, widgets } = board;
  const show = preview(board, item);
  let dragging = false;
  let next = widgets;
  return track(board, source, event, {
    release,
    update(move, mark) {
      const distance = Math.hypot(
        move.clientX - event.clientX,
        move.clientY - event.clientY,
      );
      if (!dragging && distance < 5) {
        return false;
      }
      dragging = true;
      source.dataset.rvAdding = '';
      host.dataset.rvPlacing = source.getAttribute('aria-label') ?? item.id;
      next = show(move, mark);
      return true;
    },
    finish(commit) {
      if (!dragging) {
        return;
      }
      suppressClick(source);
      delete source.dataset.rvAdding;
      if (commit && next !== widgets) {
        board.onChange([...next], item.id, 'add');
      }
    },
  });
}

export function paletteEntry(board: Board, event: PointerEvent) {
  const source = (event.target as Element).closest<HTMLElement>(
    '[data-rv-add]',
  );
  if (!source || board.stacked() || source.matches(':disabled')) {
    return;
  }
  const entry = board.palette?.create(source.dataset.rvAdd!);
  if (!entry) {
    return;
  }
  const item = { ...entry, x: 0, y: 0 };
  if (
    !isDashboardLayout([item], board.columns) ||
    board.widgets.some((w) => w.id === item.id)
  ) {
    return;
  }
  return { source, item };
}
