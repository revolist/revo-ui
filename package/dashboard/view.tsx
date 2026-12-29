import { Fragment, h, type ComponentChildren, type RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import {
  attachDashboardLayout,
  type DashboardLayoutOptions,
} from './controller';
import type { DashboardAction, DashboardWidget } from './layout';
import type { DashboardBreakpoint } from './breakpoints';
import type { DashboardPalette } from './palette';

export type WidgetGridItem = Omit<DashboardWidget, 'id'>;

export interface WidgetGridBindings {
  /** Spread onto the single root of the widget. */
  root: { 'data-rv-widget': string };
  /** Spread onto a focusable move handle if the widget should be movable. */
  move: { 'data-rv-move': '' };
  /** Spread onto a focusable resize handle. Override the edge to use another handle. */
  resize: { 'data-rv-resize': 'se' };
}

export interface WidgetGridChange<T extends WidgetGridItem> {
  item: T;
  action: DashboardAction;
  breakpoint?: string;
}

export type WidgetGridOptions<T extends WidgetGridItem = WidgetGridItem> = Omit<
  DashboardLayoutOptions,
  'widgets' | 'onChange' | 'breakpoints' | 'palette'
> & {
  breakpoints?: readonly (Omit<DashboardBreakpoint, 'widgets'> & {
    widgets?: readonly T[];
  })[];
  palette?: Omit<DashboardPalette, 'create'> & {
    create: (key: string) => Omit<T, 'x' | 'y'> | undefined;
  };
};

export interface WidgetGridProps<T extends WidgetGridItem = WidgetGridItem> {
  layout: readonly T[];
  onLayoutChange: (layout: T[], change: WidgetGridChange<T>) => void;
  /** Supply a stable key for reconstructed items or alternate saved layouts. */
  getKey?: (item: T) => string;
  options?: WidgetGridOptions<T>;
  /** Render the entire widget, including any title, content and controls. */
  children: (widget: T, bindings: WidgetGridBindings) => ComponentChildren;
  hostRef?: RefObject<HTMLDivElement>;
  className?: string;
}

type Keyed<T extends WidgetGridItem> = DashboardWidget & { item: T };

function createKeys<T extends WidgetGridItem>() {
  const keys = new WeakMap<T, string>();
  let sequence = 0;
  return (getKey?: WidgetGridProps<T>['getKey']) => {
    function identify(item: T): Keyed<T> {
      let id = getKey ? getKey(item) : keys.get(item);
      if (id === undefined) {
        id = 'rv-grid-' + ++sequence;
        keys.set(item, id);
      }
      return { ...item, id, item };
    }
    function restore({ id, item, x, y, width, height }: Keyed<T>): T {
      const result = { ...item, x, y, width, height };
      keys.set(result, id);
      return result;
    }
    return { identify, restore };
  };
}

function nativeOptions<T extends WidgetGridItem>(
  identify: (item: T) => Keyed<T>,
  options?: WidgetGridOptions<T>,
) {
  const { breakpoints, palette, ...metrics } = options ?? {};
  return {
    ...metrics,
    breakpoints: breakpoints?.map((point) => ({
      ...point,
      widgets: point.widgets?.map(identify),
    })),
    palette: palette && {
      element: palette.element,
      create(key: string) {
        const item = palette.create(key);
        return item && identify({ ...item, x: 0, y: 0 } as T);
      },
    },
  };
}

/** Lay out caller-provided widgets. Compose toolbar controls separately. */
export function WidgetGrid<T extends WidgetGridItem>({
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
  const { identify, restore } = keys.current(getKey);
  const widgets = layout.map(identify);
  useLayoutEffect(() => {
    return attachDashboardLayout<Keyed<T>>(host.current!, {
      ...nativeOptions(identify, options),
      widgets,
      onChange(next, id, action, breakpoint) {
        const updated = next.map(restore);
        const index = next.findIndex((widget) => widget.id === id);
        // Removed widgets are still available in the pre-edit layout.
        const item =
          index === -1
            ? widgets.find((widget) => widget.id === id)?.item
            : updated[index];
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
