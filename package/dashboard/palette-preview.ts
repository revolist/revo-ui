import { isDashboardLayout, type DashboardWidget } from './layout-model';
import { placeCandidate } from './placement';
import { allowsPlacement } from './policies';
import { paint } from './presentation';
import type { Board } from './drag';

function locate<T extends DashboardWidget>(
  board: Board<T>,
  event: PointerEvent,
  item: T,
) {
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
      Math.round(
        (top + host.scrollTop + gap / 2) / (rowHeight + gap) - item.height / 2,
      ),
    ),
  );
  return { ...item, x, y };
}

export interface PalettePreview<T extends DashboardWidget> {
  widgets: readonly T[];
  id: string;
  action: 'add' | 'replace';
  blocker?: DashboardWidget;
}

interface ReplacementZone {
  zone: HTMLElement;
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function readZones<T extends DashboardWidget>(board: Board<T>) {
  if (!board.palette?.replace) {
    return [];
  }
  const { host } = board;
  const origin = host.getBoundingClientRect();
  const zones: ReplacementZone[] = [];
  for (const zone of host.querySelectorAll<HTMLElement>('[data-rv-replace]')) {
    const node = zone.closest<HTMLElement>('[data-rv-widget]');
    if (node?.parentElement !== host || !node.dataset.rvWidget) {
      continue;
    }
    const bounds = zone.getBoundingClientRect();
    if (bounds.width > 0 && bounds.height > 0) {
      zones.push({
        zone,
        id: node.dataset.rvWidget,
        left: bounds.left - origin.left + host.scrollLeft,
        right: bounds.right - origin.left + host.scrollLeft,
        top: bounds.top - origin.top + host.scrollTop,
        bottom: bounds.bottom - origin.top + host.scrollTop,
      });
    }
  }
  return zones;
}

function currentBounds(host: HTMLElement, entry: ReplacementZone) {
  const { zone, id } = entry;
  const widget = zone.closest<HTMLElement>('[data-rv-widget]');
  if (
    !zone.isConnected ||
    widget?.parentElement !== host ||
    widget.dataset.rvWidget !== id
  ) {
    return;
  }
  const bounds = zone.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) {
    return;
  }
  return bounds;
}

function visible(zone: HTMLElement) {
  const visibility =
    zone.ownerDocument.defaultView?.getComputedStyle(zone).visibility;
  return visibility !== 'hidden' && visibility !== 'collapse';
}

function inside(
  {
    left,
    top,
    right,
    bottom,
  }: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>,
  x: number,
  y: number,
) {
  return x >= left && x <= right && y >= top && y <= bottom;
}

function replacementZone(
  host: HTMLElement,
  zones: readonly ReplacementZone[],
  event: PointerEvent,
) {
  const origin = host.getBoundingClientRect();
  const x = event.clientX - origin.left + host.scrollLeft;
  const y = event.clientY - origin.top + host.scrollTop;
  let previous: ReplacementZone | undefined;
  for (const zone of zones) {
    const bounds = currentBounds(host, zone);
    if (!bounds) {
      continue;
    }
    if (inside(bounds, event.clientX, event.clientY) && visible(zone.zone)) {
      return zone;
    }
    if (!previous && inside(zone, x, y) && visible(zone.zone)) {
      previous = zone;
    }
  }
  // An insertion preview may push a visible replacement target away from the pointer.
  return previous;
}

function replace<T extends DashboardWidget>(
  board: Board<T>,
  id: string,
  incoming: T,
): PalettePreview<T> {
  const { columns, constraints, savedWidgets, widgets } = board;
  const target = savedWidgets.find((widget) => widget.id === id);
  const blocked: PalettePreview<T> = {
    widgets,
    id,
    action: 'replace',
    blocker: target,
  };
  if (!target || target.locked) {
    return blocked;
  }
  const supplied = board.palette!.replace!(target, incoming);
  if (!supplied) {
    return blocked;
  }
  const { x, y, width, height, pinnedAxis } = target;
  const candidate = { ...supplied, id, x, y, width, height, pinnedAxis };
  if (
    !isDashboardLayout([candidate], columns) ||
    !allowsPlacement(constraints, {
      action: 'replace',
      current: target,
      candidate,
      columns,
    })
  ) {
    return blocked;
  }
  // Match the visible box for projection; the save callback restores manual spans.
  const next = widgets.map((widget) =>
    widget.id === id
      ? {
          ...candidate,
          x: widget.x,
          y: widget.y,
          width: widget.width,
          height: widget.height,
        }
      : widget,
  );
  return { widgets: next, id, action: 'replace' };
}

function add<T extends DashboardWidget>(
  board: Board<T>,
  target: T,
): PalettePreview<T> {
  let blocker: DashboardWidget | undefined;
  const widgets = placeCandidate(board.widgets, target, board.columns, 'add', {
    float: board.float,
    collision: board.collision,
    constraints: board.constraints,
    onBlocked(item) {
      blocker = item;
    },
  });
  return { widgets, id: target.id, action: 'add', blocker };
}

function showPreview<T extends DashboardWidget>(
  board: Board<T>,
  result: PalettePreview<T>,
  zone: HTMLElement | undefined,
) {
  const { host, widgets } = board;
  paint(host, result.widgets, false);
  if (result.widgets === widgets) {
    delete host.dataset.rvPreview;
    return;
  }
  if (zone) {
    zone.setAttribute('data-rv-hover', '');
    host.dataset.rvPreview = 'replace';
    return;
  }
  const target = result.widgets.find((item) => item.id === result.id)!;
  host.dataset.rvPreview = 'add';
  host.style.setProperty(
    '--rv-dashboard-column',
    `${target.x + 1} / span ${target.width}`,
  );
  host.style.setProperty(
    '--rv-dashboard-row',
    `${target.y + 1} / span ${target.height}`,
  );
}

function previewKey(
  replacement: { id: string } | undefined,
  target?: DashboardWidget,
) {
  if (replacement) {
    return 'replace:' + replacement.id;
  }
  return target ? `add:${target.x}:${target.y}` : '';
}

export function palettePreview<T extends DashboardWidget>(
  board: Board<T>,
  item: T,
) {
  const { widgets } = board;
  const initial: PalettePreview<T> = { widgets, id: item.id, action: 'add' };
  let key = '';
  let next = initial;
  let current: ReplacementZone | undefined;
  let zones: readonly ReplacementZone[] | undefined;
  return {
    show(event: PointerEvent, mark: (item?: DashboardWidget) => void) {
      zones ??= readZones(board);
      const replacement = replacementZone(board.host, zones, event);
      const target = replacement ? undefined : locate(board, event, item);
      const destination = previewKey(replacement, target);
      if (destination !== key || replacement?.zone !== current?.zone) {
        key = destination;
        current?.zone.removeAttribute('data-rv-hover');
        current = replacement;
        if (replacement) {
          next = replace(board, replacement.id, item);
        } else {
          next = target ? add(board, target) : initial;
        }
        mark(next.blocker);
        showPreview(board, next, current?.zone);
      }
      return next;
    },
    canDrop(event: PointerEvent) {
      if (!current) {
        return true;
      }
      const bounds = currentBounds(board.host, current);
      return (
        !!bounds &&
        inside(bounds, event.clientX, event.clientY) &&
        visible(current.zone)
      );
    },
    clear() {
      current?.zone.removeAttribute('data-rv-hover');
    },
  };
}
