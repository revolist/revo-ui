import { Fragment, h, type ComponentChildren, type RefObject } from 'preact';
import { useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import {
  createWidgetGrid,
  type WidgetGridBindings,
  type WidgetGridConfig,
  type WidgetGridItem,
} from './bindings';
export type {
  WidgetGridBindings,
  WidgetGridItem,
  WidgetGridChange,
  WidgetGridOptions,
} from './bindings';

export interface WidgetGridProps<
  T extends object = WidgetGridItem,
> extends WidgetGridConfig<T> {
  /** Supply a stable key for reconstructed items or alternate saved layouts. */
  getKey?: (item: T & WidgetGridItem) => string;
  /** Render the entire widget, including any title, content and controls. */
  children: (
    widget: T & WidgetGridItem,
    bindings: WidgetGridBindings,
  ) => ComponentChildren;
  hostRef?: RefObject<HTMLDivElement>;
  className?: string;
}

interface GridBinding {
  host: HTMLDivElement;
  roots: Element[];
  dispose: () => void;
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
  const grid = useMemo(() => createWidgetGrid<T>(getKey), [getKey]);
  const callback = useRef(onLayoutChange);
  const binding = useRef<GridBinding>();
  useLayoutEffect(() => {
    callback.current = onLayoutChange;
    const element = host.current!;
    const current = binding.current;
    const roots = Array.from(element.children);
    if (
      current?.host === element &&
      current.roots.length === roots.length &&
      roots.every((root, index) => root === current.roots[index])
    ) {
      return;
    }
    current?.dispose();
    const dispose = grid.attach(element, {
      layout,
      options,
      onLayoutChange: (...args) => callback.current(...args),
    });
    binding.current = { host: element, roots, dispose };
  });
  useLayoutEffect(
    () => () => {
      binding.current?.dispose();
      binding.current = undefined;
    },
    [grid, host, layout, options],
  );
  return (
    <div
      ref={host}
      class={className ? 'rv-dashboard ' + className : 'rv-dashboard'}
    >
      {layout.map((item) => {
        const bindings = grid.bindings(item);
        return (
          <Fragment key={bindings.root['data-rv-widget']}>
            {children(item, bindings)}
          </Fragment>
        );
      })}
    </div>
  );
}
