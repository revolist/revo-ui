import { Fragment, h, type ComponentChildren, type RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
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
  palette?: Omit<DashboardPalette, 'create'> & {
    create: (key: string) => Omit<GridInput<T>, 'x' | 'y'> | undefined;
  };
};

export interface WidgetGridProps<T extends object = WidgetGridItem> {
  layout: readonly GridInput<T>[];
  onLayoutChange: (
    layout: GridOutput<T>[],
    change: WidgetGridChange<T>,
  ) => void;
  /** Supply a stable key for reconstructed items or alternate saved layouts. */
  getKey?: (item: GridInput<T>) => string;
  options?: WidgetGridOptions<T>;
  /** Render the entire widget, including any title, content and controls. */
  children: (
    widget: GridInput<T>,
    bindings: WidgetGridBindings,
  ) => ComponentChildren;
  hostRef?: RefObject<HTMLDivElement>;
  className?: string;
}

type Draft<T> = WidgetGridItem &
  AutomaticWidgetSize & {
    id: string;
    item: GridInput<T>;
    initialFill?: DashboardGapFill;
  };
type Keyed<T> = Draft<T> & DashboardWidget;

function automaticFill(item: WidgetGridItem, inherited: DashboardGapFill) {
  if (item.gapFill !== undefined) {
    return item.gapFill;
  }
  if (item.width !== undefined && item.height !== undefined) {
    return;
  }
  const axes = fillAxes(inherited);
  return fillMode(
    axes.horizontal || item.width === undefined,
    axes.vertical || item.height === undefined,
  );
}

function createKeys<T extends object>() {
  const keys = new WeakMap<T, string>();
  let sequence = 0;
  return (
    getKey: WidgetGridProps<T>['getKey'],
    inherited: DashboardGapFill,
  ) => {
    function identify(item: GridInput<T>): Draft<T> {
      let id = getKey ? getKey(item) : keys.get(item);
      if (id === undefined) {
        id = 'rv-grid-' + ++sequence;
        keys.set(item, id);
      }
      const gapFill = automaticFill(item, inherited);
      return {
        ...item,
        id,
        item,
        gapFill,
        initialFill: gapFill,
        [automaticSize]: {
          width: item.width === undefined,
          height: item.height === undefined,
        },
      };
    }
    function restore(widget: Keyed<T>): GridOutput<T> {
      const { id, item, x, y, width, height, gapFill, initialFill } = widget;
      const automatic = widget[automaticSize];
      const result = {
        ...item,
        x,
        y,
        ...(automatic?.width ? {} : { width }),
        ...(automatic?.height ? {} : { height }),
        ...(gapFill !== initialFill ? { gapFill } : {}),
      };
      keys.set(result, id);
      return result;
    }
    return { identify, restore };
  };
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
        const input = palette.create(key);
        if (!input) {
          return;
        }
        const item = { ...input, x: 0, y: 0 } as GridInput<T>;
        return { ...identify(item), ...defaultSize(item, activeColumns) };
      },
    },
  };
}

/** Lay out caller-provided widgets. Compose toolbar controls separately. */
export function WidgetGrid<T extends object>({
  layout,
  onLayoutChange,
  getKey,
  options,
  children,
  hostRef,
  className,
}: WidgetGridProps<T>) {
  const localRef = useRef<HTMLDivElement>(null);
  const host = hostRef ?? localRef;
  const keys = useRef<ReturnType<typeof createKeys<T>>>();
  keys.current ??= createKeys<T>();
  const { identify, restore } = keys.current(getKey, options?.gapFill ?? 'off');
  const widgets = resolveWidgetLayout(
    layout.map(identify),
    options?.columns ?? 12,
  );
  useLayoutEffect(() => {
    return attachDashboardLayout<Keyed<T>>(host.current!, {
      ...nativeOptions(identify, options),
      widgets,
      onChange(next, id, action, breakpoint) {
        const updated = next.map(restore);
        const index = next.findIndex((widget) => widget.id === id);
        const removed =
          index === -1 && widgets.find((widget) => widget.id === id);
        // Removed widgets are still available in the pre-edit layout.
        const item = removed ? restore(removed) : updated[index];
        if (item) {
          onLayoutChange(updated, { item, action, breakpoint });
        }
      },
    });
  }, [host, layout, onLayoutChange, getKey, options]);

  return (
    <div ref={host} class={className}>
      {widgets.map(({ id, item }) => (
        <Fragment key={id}>
          {children(item, {
            root: { 'data-rv-widget': id },
            move: { 'data-rv-move': '' },
            resize: { 'data-rv-resize': 'se' },
          })}
        </Fragment>
      ))}
    </div>
  );
}
