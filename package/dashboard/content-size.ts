import { type Board } from './drag';
import { dashboardOrder, place, type DashboardWidget } from './layout';
import { widgetNodes } from './presentation';

function fitsContent(item: DashboardWidget) {
  return item.sizeToContent && !item.locked && !item.noResize;
}

function naturalHeight(node: HTMLElement, content: HTMLElement) {
  const view = node.ownerDocument.defaultView!;
  const style = view.getComputedStyle(node);
  const chrome = [
    style.paddingBlockStart,
    style.paddingBlockEnd,
    style.borderBlockStartWidth,
    style.borderBlockEndWidth,
  ].reduce((sum, value) => sum + (parseFloat(value) || 0), 0);
  return content.getBoundingClientRect().height + chrome;
}

function contentTargets(
  host: HTMLElement,
  widgets: readonly DashboardWidget[],
) {
  const fitted = widgets.filter(fitsContent);
  const nodes = fitted.length ? widgetNodes(host) : undefined;
  const targets = new Map<
    string,
    { node: HTMLElement; content: HTMLElement }
  >();
  for (const item of fitted) {
    const node = nodes?.get(item.id);
    // The marker is a direct child so nested widget grids remain independent.
    const content = node?.querySelector<HTMLElement>(
      ':scope > [data-rv-content]',
    );
    if (node && content) {
      targets.set(item.id, { node, content });
    }
  }
  return targets;
}

/** Measure intrinsic content after columns have been applied. */
export function contentSizing<T extends DashboardWidget>(board: Board<T>) {
  const { host, widgets, rowHeight, gap } = board;
  const targets = contentTargets(host, widgets);

  return {
    active: targets.size > 0,
    fit(layout: readonly T[], stacked: boolean) {
      let next = layout;
      for (const source of [...layout].sort(dashboardOrder)) {
        const target = targets.get(source.id);
        if (!target) {
          continue;
        }
        const item = next.find((widget) => widget.id === source.id)!;
        const pixels = naturalHeight(target.node, target.content);
        const rows = Math.ceil((pixels + gap) / (rowHeight + gap));
        const height = Math.min(
          rows,
          item.maxHeight ?? Number.MAX_SAFE_INTEGER,
        );
        if (height > item.height) {
          const resized = { ...item, height };
          next = stacked
            ? next.map((widget) => (widget === item ? resized : widget))
            : place(next, resized, true);
        }
      }
      return next;
    },
    observe(refresh: () => void) {
      if (!targets.size) {
        return () => {};
      }
      const view = host.ownerDocument.defaultView!;
      let frame = 0;
      const observer = new view.ResizeObserver(() => {
        view.cancelAnimationFrame(frame);
        frame = view.requestAnimationFrame(refresh);
      });
      for (const { content } of targets.values()) {
        observer.observe(content);
      }
      return () => {
        observer.disconnect();
        view.cancelAnimationFrame(frame);
      };
    },
  };
}

/** Keep measured height out of the user's saved layout. */
export function keepManualHeights<T extends DashboardWidget>(
  manual: readonly T[],
  next: T[],
  resizedId?: string,
) {
  const heights = new Map(manual.map((item) => [item.id, item.height]));
  return next.map((item) => {
    const height = heights.get(item.id);
    return height === undefined ||
      item.id === resizedId ||
      height === item.height
      ? item
      : { ...item, height };
  });
}
