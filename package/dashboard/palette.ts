import { track } from './session';
import { announceRejected } from './feedback';
import { isDashboardLayout, type DashboardWidget } from './layout-model';
import { palettePreview, type PalettePreview } from './palette-preview';
import type { Board } from './drag';

export interface DashboardPalette<T extends DashboardWidget = DashboardWidget> {
  /** Container with focusable data-rv-add="type" controls. */
  element: HTMLElement;
  /** Create a unique instance for each drag. Return nothing to reject it. */
  create: (type: string, columns?: number) => Omit<T, 'x' | 'y'> | undefined;
  /** Return a replacement for an explicit data-rv-replace drop zone or reject it. */
  replace?: (target: T, incoming: T) => T | undefined;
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

function finishPreview<T extends DashboardWidget>(
  board: Board<T>,
  incoming: T,
  next: PalettePreview<T> | undefined,
  commit: boolean,
) {
  if (!next) {
    return;
  }
  if (commit) {
    if (next.widgets !== board.widgets) {
      board.onChange([...next.widgets], next.id, next.action);
    } else {
      announceRejected(board, next.action, next.id, next.blocker);
    }
    return;
  }
  if (!board.disposed) {
    board.announce?.({
      status: 'cancelled',
      action: next.action,
      id: next.id || incoming.id,
      displaced: [],
    });
  }
}

export function dragFromPalette<T extends DashboardWidget>(
  board: Board<T>,
  event: PointerEvent,
  { source, item }: { source: HTMLElement; item: T },
  release: () => void,
) {
  const { host } = board;
  const previewer = palettePreview(board, item);
  let dragging = false;
  let next: PalettePreview<T> | undefined;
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
      host.dataset.rvPaletteDrag = '';
      host.dataset.rvPlacing = source.getAttribute('aria-label') ?? item.id;
      next = previewer.show(move, mark);
      return true;
    },
    canDrop: previewer.canDrop,
    finish(commit) {
      if (!dragging) {
        return;
      }
      suppressClick(source);
      delete source.dataset.rvAdding;
      previewer.clear();
      finishPreview(board, item, next, commit);
    },
  });
}

export function paletteEntry<T extends DashboardWidget>(
  board: Board<T>,
  event: PointerEvent,
) {
  const source = (event.target as Element).closest<HTMLElement>(
    '[data-rv-add]',
  );
  if (!source || board.stacked() || source.matches(':disabled')) {
    return;
  }
  const entry = board.palette?.create(source.dataset.rvAdd!, board.columns);
  if (!entry) {
    return;
  }
  const item = { ...entry, x: 0, y: 0 } as T;
  if (
    !isDashboardLayout([item], board.columns) ||
    board.widgets.some((w) => w.id === item.id)
  ) {
    return;
  }
  return { source, item };
}
