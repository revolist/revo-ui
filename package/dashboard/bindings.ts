import {
  attachDashboardLayout,
  type DashboardLayoutOptions,
} from './controller';
import type {
  DashboardAction,
  DashboardGapFill,
  DashboardWidget,
} from './layout';
import { fillAxes, fillMode } from './gap-fill';
import { automaticSize, type AutomaticWidgetSize } from './geometry';
import type { DashboardBreakpoint } from './breakpoints';
import type { DashboardPalette } from './palette';
import {
  defaultSize,
  resolveWidgetLayout,
  type WidgetGridItem,
} from './default-layout';

export type { WidgetGridItem } from './default-layout';
type GridInput<T> = T & WidgetGridItem;
type GridOutput<T> = GridInput<T> & Pick<DashboardWidget, 'x' | 'y'>;

export interface WidgetGridBindings {
  /** Spread onto the single root of the widget. */
  root: { 'data-rv-widget': string };
  /** Spread onto a focusable move handle if the widget should be movable. */
  move: { 'data-rv-move': '' };
  /** Spread onto a focusable resize handle. Override the edge to use another handle. */
  resize: { 'data-rv-resize': 'se' };
}

export interface WidgetGridChange<T extends object> {
  item: GridOutput<T>;
  action: DashboardAction;
  breakpoint?: string;
}

export type WidgetGridOptions<T extends object = WidgetGridItem> = Omit<
  DashboardLayoutOptions,
  'widgets' | 'onChange' | 'breakpoints' | 'palette'
> & {
  breakpoints?: readonly (Omit<DashboardBreakpoint, 'widgets'> & {
    widgets?: readonly GridInput<T>[];
  })[];
  palette?: Pick<DashboardPalette, 'element'> & {
    create: (
      key: string,
      columns?: number,
    ) => Omit<GridInput<T>, 'x' | 'y'> | undefined;
    /** Return the replacement item with the original application key.
     * The validated slot is emitted with explicit dimensions.
     */
    replace?: (
      target: GridInput<T>,
      incoming: GridInput<T>,
    ) => GridInput<T> | undefined;
  };
};

export interface WidgetGridConfig<T extends object = WidgetGridItem> {
  layout: readonly GridInput<T>[];
  onLayoutChange: (
    layout: GridOutput<T>[],
    change: WidgetGridChange<T>,
  ) => void;
  options?: WidgetGridOptions<T>;
}

type Draft<T> = WidgetGridItem &
  AutomaticWidgetSize & {
    id: string;
    item: GridInput<T>;
  };
type Keyed<T> = Draft<T> & DashboardWidget;

function automaticFill(item: WidgetGridItem, inherited: DashboardGapFill) {
  if (item.width !== undefined && item.height !== undefined) {
    return item.gapFill;
  }
  const axes = fillAxes(item.gapFill ?? inherited);
  return fillMode(
    axes.horizontal || item.width === undefined,
    axes.vertical || item.height === undefined,
  );
}

function createKeys<T extends object>(getKey?: (item: GridInput<T>) => string) {
  const keys = new WeakMap<T, string>();
  let sequence = 0;
  function key(item: GridInput<T>) {
    let id = getKey ? getKey(item) : keys.get(item);
    if (id === undefined) {
      id = 'rv-grid-' + ++sequence;
      keys.set(item, id);
    }
    return id;
  }
  function identify(item: GridInput<T>, inherited: DashboardGapFill): Draft<T> {
    const id = key(item);
    const gapFill = automaticFill(item, inherited);
    return {
      ...item,
      id,
      item,
      gapFill,

      [automaticSize]: {
        width: item.width === undefined,
        height: item.height === undefined,
      },
    };
  }
  function restore(widget: Keyed<T>): GridOutput<T> {
    const { id, item, x, y, width, height, pinnedAxis } = widget;
    const automatic = widget[automaticSize];
    const result = {
      ...item,
      x,
      y,
      ...(automatic?.width ? {} : { width }),
      ...(automatic?.height ? {} : { height }),
      ...(pinnedAxis && { pinnedAxis }),
    };
    keys.set(result, id);
    return result;
  }
  return { key, identify, restore };
}

function nativeOptions<T extends object>(
  identify: (item: GridInput<T>) => Draft<T>,
  options?: WidgetGridOptions<T>,
) {
  const { breakpoints, palette, columns = 12, ...metrics } = options ?? {};
  return {
    ...metrics,
    columns,
    breakpoints: breakpoints?.map((point) => ({
      ...point,
      widgets:
        point.widgets &&
        resolveWidgetLayout(
          point.widgets.map(identify),
          point.columns ?? columns,
        ),
    })),
    palette: palette && {
      element: palette.element,
      create(key: string, activeColumns = columns) {
        const input = palette.create(key, activeColumns);
        if (!input) {
          return;
        }
        const item = { ...input, x: 0, y: 0 } as GridInput<T>;
        return { ...identify(item), ...defaultSize(item, activeColumns) };
      },
      replace:
        palette.replace &&
        ((target: Keyed<T>, incoming: Keyed<T>) => {
          const input = palette.replace?.(target.item, incoming.item);
          if (!input) {
            return;
          }
          const item = {
            ...input,
            x: target.x,
            y: target.y,
            // Replacement commits the validated slot even when the previous
            // widget used automatic sizing. New constraints can change auto spans.
            width: target.width,
            height: target.height,
            pinnedAxis: target.pinnedAxis,
          };
          return {
            ...target,
            ...identify(item),
            id: target.id,
            width: target.width,
            height: target.height,
          };
        }),
    },
  };
}

/** Create once per grid. Render keyed items with bindings(), then attach after each layout commit. */
export function createWidgetGrid<T extends object = WidgetGridItem>(
  getKey?: (item: GridInput<T>) => string,
) {
  const keys = createKeys<T>(getKey);

  function bindings(item: GridInput<T>): WidgetGridBindings {
    return {
      root: { 'data-rv-widget': keys.key(item) },
      move: { 'data-rv-move': '' },
      resize: { 'data-rv-resize': 'se' },
    };
  }

  function attach(
    host: HTMLElement,
    { layout, options, onLayoutChange }: WidgetGridConfig<T>,
  ) {
    const { restore } = keys;
    const identify = (item: GridInput<T>) =>
      keys.identify(item, options?.gapFill ?? 'off');
    const widgets = resolveWidgetLayout(
      layout.map(identify),
      options?.columns ?? 12,
    );
    const native = nativeOptions(identify, options);
    return attachDashboardLayout<Keyed<T>>(host, {
      ...native,
      widgets,
      onChange(next, id, action, breakpoint) {
        const updated = next.map(restore);
        const index = next.findIndex((widget) => widget.id === id);
        const original =
          native.breakpoints?.find((point) => point.id === breakpoint)
            ?.widgets ?? widgets;
        const removed =
          index === -1 && original.find((widget) => widget.id === id);
        const item = removed ? restore(removed) : updated[index];
        if (item) {
          onLayoutChange(updated, { item, action, breakpoint });
        }
      },
    });
  }
  return { bindings, attach };
}
