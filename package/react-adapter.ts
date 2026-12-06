import {
  ensureComponentStyles,
  componentStyles,
  type ComponentStyles,
} from './core/component-styles';
import {
  createElement,
  useCallback,
  useInsertionEffect,
  forwardRef,
  isValidElement,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type PropsWithoutRef,
  type ReactNode,
  type Ref,
  type RefAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import type {
  ComponentChildren,
  ComponentProps,
  ComponentType,
  VNode,
} from 'preact';
import {
  createFrameworkMount,
  type UiContentTarget,
  type UiFrameworkMount,
} from './framework-mount';
import {
  componentNestedSlots,
  type UiNestedRootKeys,
  type UiNestedSlotContexts,
} from './component-metadata';
import type {
  UiFrameworkComponentName,
  UiFrameworkProps,
} from './framework-nested-types';
import {
  restoreNestedCallbackArguments,
  withNestedFrameworkContent,
} from './nested-framework-content';

export interface UiReactHandle {
  element: HTMLDivElement | null;
}
export const contentProps = [
  'children',
  'title',
  'action',
  'completedContent',
  'startLabel',
  'selectionLabel',
  'endLabel',
  'visual',
  'footer',
  'label',
  'description',
  'icon',
  'summary',
  'start',
  'end',
  'empty',
  'highlight',
  'actions',
  'heading',
  'placeholder',
  'indicator',
  'avatar',
  'timestamp',
  'header',
  'details',
  'formatted',
  'hint',
  'iconContent',
  'content',
  'loadingContent',
  'errorContent',
  'caption',
  'count',
  'detail',
  'leading',
  'trailing',
  'shortcut',
  'info',
] as const;
type ContentKey = (typeof contentProps)[number];
type ReactNested<T> = 0 extends 1 & T
  ? T
  : T extends (...args: infer A) => infer R
    ? [Extract<R, VNode<any> | readonly ComponentChildren[]>] extends [never]
      ? T
      : (...args: A) => ReactNode
    : T extends VNode<any>
      ? ReactNode
      : T extends readonly unknown[]
        ? { [K in keyof T]: ReactNested<T[K]> }
        : T extends Date | HTMLElement
          ? T
          : T extends object
            ? { [K in keyof T]: ReactNested<T[K]> }
            : T;
// A content-named prop may also be a scalar or action-options object. Preserve
// those contracts instead of turning e.g. FieldList.empty into arbitrary JSX.
type ReactContent<T> = [
  Extract<T, VNode<any> | readonly ComponentChildren[]>,
] extends [never]
  ? T
  : ReactNode;
type Tail<A extends unknown[]> = A extends [unknown, ...infer Rest] ? Rest : A;
type RenderArgs<A extends unknown[], K, Factories> = K extends Factories
  ? K extends 'renderPlaceholder' | 'renderSelectedValue'
    ? Tail<A> extends [infer Value, ...unknown[]]
      ? [value: Value]
      : []
    : Tail<A>
  : A;
type RenderProp<F, K, Factories> =
  NonNullable<F> extends (...args: infer A) => infer R
    ? 0 extends 1 & R
      ? (...args: RenderArgs<A, K, Factories>) => ReactNode
      : Exclude<R, void | (() => void)> extends never
        ? F
        : (...args: RenderArgs<A, K, Factories>) => ReactNode
    : F;
export type ReactUiProps<
  P,
  Factories extends string = never,
  NestedKeys extends string = never,
  NativeRenderKeys extends string = never,
> = {
  [K in keyof Omit<P, ContentKey | 'ref' | 'key'>]: K extends `render${string}`
    ? K extends NativeRenderKeys
      ? P[K]
      : RenderProp<P[K], K, Factories>
    : K extends NestedKeys
      ? ReactNested<P[K]>
      : P[K];
} & {
  [K in Extract<keyof P, ContentKey>]?: K extends 'visual'
    ? P[K] extends infer V
      ? V extends object
        ? Omit<V, 'icon'> & { icon?: ReactNode }
        : V
      : never
    : ReactContent<P[K]>;
};
type ReactNestedSlotProps<N extends string> = [N] extends [never]
  ? {}
  : N extends UiFrameworkComponentName
    ? {
        [K in keyof UiNestedSlotContexts<N> as K extends string
          ? `render${Capitalize<K>}`
          : never]?: (
          scope: ReactNested<UiNestedSlotContexts<N>[K]>,
        ) => ReactNode;
      }
    : {};
type FrameworkProps<C extends ComponentType<any>, N extends string> = [
  N,
] extends [never]
  ? ComponentProps<C>
  : N extends UiFrameworkComponentName
    ? UiFrameworkProps<N>
    : ComponentProps<C>;
type ReactNestedKeys<N extends string> = N extends UiFrameworkComponentName
  ? UiNestedRootKeys<N>
  : never;
export type ReactUiComponent<
  C extends ComponentType<any>,
  Factories extends string = never,
  N extends string = never,
> = ForwardRefExoticComponent<
  PropsWithoutRef<
    ReactUiProps<
      FrameworkProps<C, N>,
      Factories,
      ReactNestedKeys<N>,
      N extends 'CollapsibleSection' ? 'renderRoot' : never
    > &
      ReactNestedSlotProps<N>
  > &
    RefAttributes<UiReactHandle>
>;

export function createReactAdapter<
  C extends ComponentType<any>,
  const F extends readonly string[] = [],
  const N extends string = string,
>(
  component: C,
  name: N,
  options: { factoryCallbacks?: F; styles?: readonly ComponentStyles[] } = {},
): ReactUiComponent<C, F[number], N> {
  type Props = ReactUiProps<ComponentProps<C>, F[number]>;
  function AdapterContent({
    props,
    forwardedRef,
  }: {
    props: PropsWithoutRef<Props>;
    forwardedRef: Ref<UiReactHandle>;
  }) {
    const host = useRef<HTMLDivElement>(null);
    useInsertionEffect(() => {
      if (typeof document !== 'undefined')
        ensureComponentStyles(
          document,
          options.styles ?? componentStyles(component),
        );
    }, []);
    // Refs attach after insertion effects. Cover the actual owner of shadow/iframe
    // mounts before layout effects, without assuming the global document owns it.
    const attachHost = useCallback((node: HTMLDivElement | null) => {
      host.current = node;
      if (node) {
        const root = node.getRootNode();
        ensureComponentStyles(
          root.nodeType === 11 && 'host' in root
            ? (root as ShadowRoot)
            : node.ownerDocument,
          options.styles ?? componentStyles(component),
        );
      }
    }, []);
    const mount = useRef<UiFrameworkMount<ReactNode> | null>(null);
    const [targets, setTargets] = useState<UiContentTarget<ReactNode>[]>([]);
    useImperativeHandle(forwardedRef, () => ({ element: host.current }), []);
    useLayoutEffect(() => {
      setTargets([]);
      mount.current = createFrameworkMount(host.current!, setTargets, {
        styles: false,
      });
      return () => {
        mount.current?.destroy();
        mount.current = null;
      };
    }, []);
    useLayoutEffect(() => {
      mount.current?.render(component, props, (original, content) => {
        const contentKeys = new Set<string>([
          ...contentProps,
          'options',
          'source',
        ]);
        const originals = new WeakMap<object, object>();
        const remember = (copy: object, source: object) => {
          originals.set(copy, originals.get(source) ?? source);
          return copy;
        };
        const convert = (value: any): any => {
          if (isValidElement(value)) return content(value);
          if (Array.isArray(value)) {
            const converted = value.map(convert);
            return converted.some((item, index) => item !== value[index])
              ? remember(converted, value)
              : value;
          }
          if (value && Object.getPrototypeOf(value) === Object.prototype) {
            const converted = { ...value };
            let changed = false;
            for (const key of Object.keys(value)) {
              if (!contentKeys.has(key)) continue;
              converted[key] = convert(value[key]);
              changed ||= converted[key] !== value[key];
            }
            return changed ? remember(converted, value) : value;
          }
          return value;
        };
        // Keep application data/context identities intact, especially remote sources.
        const nestedSlotDefs = componentNestedSlots(name);
        const slots: Record<string, (...args: any[]) => ReactNode> = {};
        for (const key of Object.keys(nestedSlotDefs)) {
          const prop = `render${key[0].toUpperCase()}${key.slice(1)}`;
          if (typeof original[prop] === 'function') slots[key] = original[prop];
        }
        const nested = withNestedFrameworkContent(name, original, {
          slots,
          render: (slot, scope) => content(slot(scope)),
          convert,
          originals,
        });
        let result = { ...nested.props };
        for (const key of Object.keys(slots))
          delete result[`render${key[0].toUpperCase()}${key.slice(1)}`];
        for (const key of Object.keys(original))
          if (contentKeys.has(key)) result[key] = convert(result[key]);
        result = restoreNestedCallbackArguments(result, nested.originals);
        for (const [key, value] of Object.entries(result)) {
          if (
            !key.startsWith('render') ||
            typeof value !== 'function' ||
            (name === 'AiChatEmptyState' && key === 'renderContent') ||
            (name === 'CollapsibleSection' && key === 'renderRoot')
          )
            continue;
          result[key] = (...args: unknown[]) => {
            if (options.factoryCallbacks?.includes(key)) {
              args = args.slice(1);
              // Built-in arrow/tag VNodes belong to Preact and cannot enter React.
              if (key === 'renderPlaceholder' || key === 'renderSelectedValue')
                args = args.slice(0, 1);
            }
            return content(value(...args));
          };
        }
        return result;
      });
    }, [props]);
    return createElement(
      'div',
      { style: { display: 'contents' } },
      createElement('div', {
        ref: attachHost,
        style: { display: 'contents' },
        'data-rv-react-host': name,
      }),
      ...targets.map((target) =>
        createPortal(target.content, target.element, String(target.id)),
      ),
    );
  }
  // Preact compat clones forwarded props. Keep slot updates inside the child
  // so publishing portal targets cannot trigger another control render.
  const Adapter = forwardRef<UiReactHandle, Props>((props, ref) =>
    createElement(AdapterContent, { props, forwardedRef: ref }),
  );
  Adapter.displayName = `Rv${name}`;
  return Adapter as ReactUiComponent<C, F[number], N>;
}
