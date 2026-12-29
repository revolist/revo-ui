import {
  dragFromPalette,
  paletteEntry,
  type DashboardPalette,
} from './palette';
import { startWidgetDrag, type Handle, type Board } from './drag';
import {
  changeLayout,
  changeStack,
  isDashboardLayout,
  type DashboardWidget,
  type DashboardAction,
} from './layout';
import { paint, widgetNodes } from './presentation';
import { prepareBreakpoints, type DashboardBreakpoint } from './breakpoints';

export interface DashboardLayoutOptions<
  T extends DashboardWidget = DashboardWidget,
> {
  /** Controlled layout, with an ID matching each direct widget element. */
  widgets: readonly T[];
  /** Preserve empty rows when moving or resizing other widgets. */
  float?: boolean;
  /** Optional external drag sources. Keep click-to-add available for keyboard users. */
  palette?: DashboardPalette<T>;
  /** Dropping a move handle here proposes removal through onChange. */
  removeTarget?: HTMLElement;
  /** Number of columns. Defaults to 12. */
  columns?: number;
  /** Height of each row in pixels. Defaults to 72. */
  rowHeight?: number;
  /** Space between tracks in pixels. Defaults to 12. */
  gap?: number;
  /** Stack below this container width in pixels (640 by default). Moves change reading order and resizing changes height. Set to 0 to disable. */
  stackBelow?: number;
  /** Container-width overrides. The narrowest matching breakpoint takes precedence. */
  breakpoints?: readonly DashboardBreakpoint<T>[];
  /** Save the active layout using the breakpoint ID. It is undefined on the default layout. */
  onChange: (
    widgets: T[],
    id: string,
    action: DashboardAction,
    breakpoint?: string,
  ) => void;
}

function readHandle<T extends DashboardWidget>(
  host: HTMLElement,
  event: Event,
  widgets: readonly T[],
): Handle<T> | undefined {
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
  if (
    !item ||
    item.locked ||
    (action === 'move' ? item.noMove : item.noResize)
  ) {
    return;
  }
  return {
    node,
    control,
    item,
    action,
    edge: control.dataset.rvResize || 'se',
  };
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
function layoutMetrics({
  columns = 12,
  rowHeight = 72,
  gap = 12,
  stackBelow = 640,
}: Pick<
  DashboardLayoutOptions,
  'columns' | 'rowHeight' | 'gap' | 'stackBelow'
>) {
  if (
    ![rowHeight, gap, stackBelow].every(Number.isFinite) ||
    !(rowHeight > 0 && gap >= 0 && stackBelow >= 0)
  ) {
    throw new RangeError('Invalid dashboard layout');
  }
  return { columns, rowHeight, gap, stackBelow };
}

function configure<T extends DashboardWidget>(
  host: HTMLElement,
  options: DashboardLayoutOptions<T>,
  mode?: DashboardBreakpoint<T>['mode'],
): Board<T> {
  const { widgets, onChange } = options;
  const { columns, rowHeight, gap, stackBelow } = layoutMetrics(options);
  host.classList.add('rv-dashboard');
  host.style.setProperty('--rv-dashboard-columns', String(columns));
  host.style.setProperty('--rv-dashboard-gap', gap + 'px');
  host.style.setProperty('--rv-dashboard-row-height', rowHeight + 'px');
  host.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
  host.style.gridAutoRows = `${rowHeight}px`;
  host.style.gap = `${gap}px`;

  return {
    host,
    widgets,
    columns,
    gap,
    rowHeight,
    float: options.float ?? false,
    palette: options.palette,
    removeTarget: options.removeTarget,
    stacked: () => (mode ? mode === 'stack' : host.clientWidth < stackBelow),
    onChange,
  };
}

function proposal<T extends DashboardWidget>(board: Board<T>) {
  const { host, widgets, columns, stacked, float } = board;
  const view = host.ownerDocument.defaultView!;
  return (
    { item, action, edge }: Handle<T>,
    dx: number,
    dy: number,
    onBlocked?: (widget: DashboardWidget) => void,
  ) => {
    const horizontal = action === 'move' || /[we]/.test(edge);
    const vertical = action === 'move' || /[ns]/.test(edge);
    const direction = view.getComputedStyle(host).direction === 'rtl' ? -1 : 1;
    const movement = { dy: vertical ? dy : 0, edge, float, onBlocked };
    if (stacked()) {
      return changeStack(widgets, item, action, movement, columns);
    }
    return changeLayout(
      widgets,
      item,
      action,
      { dx: horizontal ? dx * direction : 0, ...movement },
      columns,
    );
  };
}

function clearGrid(host: HTMLElement) {
  host.classList.remove('rv-dashboard');
  delete host.dataset.rvStacked;
  for (const prop of [
    'grid-template-columns',
    'grid-auto-rows',
    'gap',
    '--rv-dashboard-columns',
    '--rv-dashboard-gap',
    '--rv-dashboard-row-height',
  ]) {
    host.style.removeProperty(prop);
  }
  for (const node of widgetNodes(host).values()) {
    node.style.gridColumn = '';
    node.style.gridRow = '';
  }
}

function bindBoard<T extends DashboardWidget>(board: Board<T>) {
  const { host, widgets, stacked, onChange } = board;
  const propose = proposal(board);
  let cancel: (() => void) | undefined;
  const refresh = () => {
    cancel?.();
    paint(host, widgets, stacked());
  };

  refresh();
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
    const release = () => {
      cancel = undefined;
    };
    if (event.currentTarget === board.palette?.element) {
      const entry = paletteEntry(board, event);
      if (entry) {
        cancel = dragFromPalette(board, event, entry, release);
      }
      return;
    }
    const handle = readHandle(host, event, widgets);
    if (!handle) {
      return;
    }
    event.preventDefault();

    cancel = startWidgetDrag(board, event, handle, propose, release);
  }
  board.palette?.element.addEventListener('pointerdown', pointer);
  host.addEventListener('keydown', keyboard);
  host.addEventListener('pointerdown', pointer);
  function dispose() {
    cancel?.();
    host.removeEventListener('keydown', keyboard);
    host.removeEventListener('pointerdown', pointer);
    board.palette?.element.removeEventListener('pointerdown', pointer);
    clearGrid(host);
  }
  return { refresh, dispose };
}

function breakpointOptions<T extends DashboardWidget>(
  options: DashboardLayoutOptions<T>,
  point: DashboardBreakpoint<T>,
): DashboardLayoutOptions<T> {
  return {
    ...options,
    widgets: point.widgets ?? options.widgets,
    columns: point.columns ?? options.columns,
    rowHeight: point.rowHeight ?? options.rowHeight,
    gap: point.gap ?? options.gap,
    onChange: (widgets, id, action) =>
      options.onChange(widgets, id, action, point.id),
  };
}

/** Bind an existing widget tree. Rebind after rendering a new controlled layout. */
export function attachDashboardLayout<T extends DashboardWidget>(
  host: HTMLElement,
  options: DashboardLayoutOptions<T>,
) {
  const { columns } = layoutMetrics(options);
  if (!isDashboardLayout(options.widgets, columns)) {
    throw new RangeError('Invalid dashboard layout');
  }
  const points = prepareBreakpoints<T>(
    options.breakpoints ?? [],
    options.widgets,
    columns,
  );
  const match = () => points.find((point) => host.clientWidth < point.maxWidth);
  let current = match();
  const resolve = () =>
    configure<T>(
      host,
      current ? breakpointOptions<T>(options, current) : options,
      current?.mode,
    );
  let binding = bindBoard(resolve());
  const disconnect = watchWidth(host, () => {
    const point = match();
    if (point === current) {
      binding.refresh();
      return;
    }
    binding.dispose();
    current = point;
    binding = bindBoard(resolve());
  });
  return () => {
    disconnect();
    binding.dispose();
  };
}
