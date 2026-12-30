import { resizeHandleAllowed } from './handles';
import { isUiMotionEnabled } from '../core/motion';
import {
  dashboardOrder,
  type DashboardGapFill,
  type DashboardWidget,
} from './layout';
import { cornerResizeOnly } from './gap-fill';

export function widgetNodes(host: HTMLElement) {
  return new Map(
    Array.from(
      host.querySelectorAll<HTMLElement>(':scope > [data-rv-widget]'),
      (node) => [node.dataset.rvWidget!, node],
    ),
  );
}

export function reflectResizeHandles(
  host: HTMLElement,
  widgets: readonly DashboardWidget[],
  mode?: DashboardGapFill,
) {
  const limited = widgets.filter(
    (widget) => widget.resizeHandles || cornerResizeOnly(widget, mode),
  );
  const nodes = limited.length ? widgetNodes(host) : undefined;
  const hidden: HTMLElement[] = [];
  for (const widget of limited) {
    const node = nodes?.get(widget.id);
    const edges = node?.querySelectorAll<HTMLElement>('[data-rv-resize]') ?? [];
    for (const edge of edges) {
      if (edge.closest('[data-rv-widget]') !== node) {
        continue;
      }
      if (!resizeHandleAllowed(widget, edge.dataset.rvResize || 'se', mode)) {
        edge.setAttribute('data-rv-resize-edge-hidden', '');
        hidden.push(edge);
      }
    }
  }
  return () =>
    hidden.forEach((edge) =>
      edge.removeAttribute('data-rv-resize-edge-hidden'),
    );
}

const siblingMotion = new WeakMap<HTMLElement, Animation>();

export function paint(
  host: HTMLElement,
  widgets: readonly DashboardWidget[],
  stacked: boolean,
  active?: HTMLElement,
) {
  host.toggleAttribute('data-rv-stacked', stacked);
  const nodes = widgetNodes(host);
  const old = new Map<HTMLElement, DOMRect>();
  if (active && isUiMotionEnabled(host)) {
    for (const node of nodes.values()) {
      if (node !== active) {
        old.set(node, node.getBoundingClientRect());
      }
    }
  }
  // Measure the visible position first, then animate from it to the new grid slot.
  for (const node of nodes.values()) {
    siblingMotion.get(node)?.cancel();
    siblingMotion.delete(node);
  }
  let row = 0;
  for (const w of [...widgets].sort(dashboardOrder)) {
    const node = nodes.get(w.id);
    if (!node) {
      continue;
    }
    node.style.gridColumn = stacked ? '1 / -1' : `${w.x + 1} / span ${w.width}`;
    node.style.gridRow = `${1 + (stacked ? row : w.y)} / span ${w.height}`;
    row += w.height;
  }
  animateSiblings(old);
}

function animateSiblings(old: Map<HTMLElement, DOMRect>) {
  for (const [node, before] of old) {
    const after = node.getBoundingClientRect();
    const x = before.left - after.left,
      y = before.top - after.top;
    if (x || y) {
      const animation = node.animate?.(
        [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }],
        { duration: 150, easing: 'ease-out' },
      );
      if (animation) {
        siblingMotion.set(node, animation);
      }
    }
  }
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

export function scrollParent(host: HTMLElement) {
  const doc = host.ownerDocument;
  let parent: HTMLElement | null = host;
  while (parent) {
    if (
      /auto|scroll/.test(doc.defaultView!.getComputedStyle(parent).overflowY) &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return doc.scrollingElement!;
}

export function scrollEdge(parent: Element, y: number) {
  const doc = parent.ownerDocument;
  const { top, bottom } =
    parent === doc.scrollingElement
      ? { top: 0, bottom: doc.documentElement.clientHeight }
      : parent.getBoundingClientRect();
  const diff = y - Math.max(top + 48, Math.min(bottom - 48, y));
  if (!diff) {
    return false;
  }
  const previous = parent.scrollTop;
  parent.scrollTop +=
    Math.sign(diff) * Math.min(16, Math.ceil(Math.abs(diff) / 3));
  return previous !== parent.scrollTop;
}
