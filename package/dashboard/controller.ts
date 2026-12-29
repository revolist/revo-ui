import { startWidgetDrag, type Handle } from './drag';
import {
  changeLayout,
  changeStack,
  isDashboardLayout,
  type DashboardWidget,
  type DashboardAction,
} from './layout';
import { paint, widgetNodes } from './presentation';

export interface DashboardLayoutOptions {
  widgets: readonly DashboardWidget[];
  /** Defaults to 12 columns, 72px rows and 12px gaps. */
  columns?: number;
  rowHeight?: number;
  gap?: number;
  /** Stack in reading order below this container width. Set to 0 to disable. */
  stackBelow?: number;
  onChange: (
    widgets: DashboardWidget[],
    id: string,
    action: DashboardAction,
  ) => void;
}

function readHandle(
  host: HTMLElement,
  event: Event,
  widgets: readonly DashboardWidget[],
): Handle | undefined {
  const control = (event.target as Element).closest<HTMLElement>(
    '[data-rv-move],[data-rv-resize]',
  );
  const node = control?.closest<HTMLElement>('[data-rv-widget]');
  if (
    !control ||
    node?.parentElement !== host ||
    control.matches(':disabled')
  ) {
    return;
  }
  const item = widgets.find((w) => w.id === node.dataset.rvWidget);
  const action = control.hasAttribute('data-rv-resize') ? 'resize' : 'move';
  if (item) {
    return { node, control, item, action };
  }
}

const keys: Record<string, number[]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function watchWidth(host: HTMLElement, refresh: () => void) {
  const view = host.ownerDocument.defaultView!;
  let resizeFrame = 0;
  let width = host.clientWidth;
  const observer = new view.ResizeObserver(() => {
    if (width === host.clientWidth) {
      return;
    }
    width = host.clientWidth;
    view.cancelAnimationFrame(resizeFrame);
    resizeFrame = view.requestAnimationFrame(refresh);
  });
  observer.observe(host);

  return () => {
    observer.disconnect();
    view.cancelAnimationFrame(resizeFrame);
  };
}
function configure(host: HTMLElement, options: DashboardLayoutOptions) {
  const {
    widgets,
    columns = 12,
    rowHeight = 72,
    gap = 12,
    stackBelow = 640,
    onChange,
  } = options;
  if (
    !isDashboardLayout(widgets, columns) ||
    ![rowHeight, gap, stackBelow].every(Number.isFinite) ||
    !(rowHeight > 0 && gap >= 0 && stackBelow >= 0)
  ) {
    throw new RangeError('Invalid dashboard layout');
  }
  host.classList.add('rv-dashboard');
  host.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
  host.style.gridAutoRows = `${rowHeight}px`;
  host.style.gap = `${gap}px`;

  return {
    host,
    widgets,
    columns,
    gap,
    rowHeight,
    stacked: () => host.clientWidth < stackBelow,
    onChange,
  };
}

function proposal(board: ReturnType<typeof configure>) {
  const { host, widgets, columns, stacked } = board;
  const view = host.ownerDocument.defaultView!;
  const direction = () =>
    view.getComputedStyle(host).direction === 'rtl' ? -1 : 1;
  return function propose({ item, action }: Handle, dx: number, dy: number) {
    if (stacked()) {
      return changeStack(widgets, item, action, dy, columns);
    }
    return changeLayout(
      widgets,
      item,
      action,
      { dx: dx * direction(), dy },
      columns,
    );
  };
}

/** Bind an existing widget tree. Rebind after rendering a new controlled layout. */
export function attachDashboardLayout(
  host: HTMLElement,
  options: DashboardLayoutOptions,
) {
  const board = configure(host, options);
  const { widgets, stacked, onChange } = board;
  const propose = proposal(board);
  let cancel: (() => void) | undefined;
  const refresh = () => {
    cancel?.();
    paint(host, widgets, stacked());
  };

  refresh();
  const disconnect = watchWidth(host, refresh);
  function keyboard(event: KeyboardEvent) {
    const handle = readHandle(host, event, widgets);
    if (!handle || cancel || !Object.hasOwn(keys, event.key)) {
      return;
    }
    event.preventDefault();
    const [dx, dy] = keys[event.key];
    const next = propose(handle, dx, dy);
    if (next !== widgets) {
      onChange([...next], handle.item.id, handle.action);
    }
  }

  function pointer(event: PointerEvent) {
    if (cancel || event.button !== 0 || !event.isPrimary) {
      return;
    }
    const handle = readHandle(host, event, widgets);
    if (!handle) {
      return;
    }
    event.preventDefault();

    cancel = startWidgetDrag(board, event, handle, propose, () => {
      cancel = undefined;
    });
  }
  host.addEventListener('keydown', keyboard);
  host.addEventListener('pointerdown', pointer);
  return () => {
    cancel?.();
    disconnect();
    host.removeEventListener('keydown', keyboard);
    host.removeEventListener('pointerdown', pointer);
    host.classList.remove('rv-dashboard');
    for (const prop of ['grid-template-columns', 'grid-auto-rows', 'gap']) {
      host.style.removeProperty(prop);
    }
    for (const node of widgetNodes(host).values()) {
      node.style.gridColumn = '';
      node.style.gridRow = '';
    }
  };
}
