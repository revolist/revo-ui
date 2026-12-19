/** @jsxImportSource preact */
import type { ClassPreset } from '../presets/types';
import { h, type ComponentChildren, type JSX, type Ref } from 'preact';
import './style.scss';
import { useSelectionListTooltips } from '../core/selection-list-tooltips';
import { useCallback } from 'preact/hooks';
import { useListboxChildren } from './listbox-children';
import { ListboxOptions, type ListboxItem } from './listbox-options';
import type { VirtualScroll } from '../option-list/virtual-geometry';
export type {
  VirtualScroll,
  VirtualScrollOptions,
} from '../option-list/virtual-geometry';

export type { ListboxItem } from './listbox-options';

type ShellProps = {
  readonly children: ComponentChildren;
  readonly className?: string;
  readonly preset?: ClassPreset;
};
/** Shared editor geometry. Consumers supply column widths and feature policy. */
export function EditorSplitLayout({
  children,
  className = '',
  preset,
}: ShellProps) {
  return (
    <div
      class={`rv-editor-split ${preset?.className ?? ''} ${className}`}
      data-part="root"
    >
      {children}
    </div>
  );
}
export function EditorPane({
  children,
  preset,
  className = '',
  scrollable = false,
}: ShellProps & { readonly scrollable?: boolean }) {
  return (
    <section
      class={`rv-editor-pane${scrollable ? ' rv-editor-pane--scrollable' : ''} ${preset?.className ?? ''} ${className}`}
      data-part="root"
    >
      {children}
    </section>
  );
}
export interface EditorListProps extends Omit<ShellProps, 'children'> {
  readonly label: string;
  readonly onSelect: (value: string) => void;
  readonly listRef?: Ref<HTMLDivElement>;
  /** Omit the inner frame when the list sits inside an editor pane. */
  readonly variant?: 'default' | 'plain';
  /** Additional room around icon/description rows. */
  readonly spacing?: 'default' | 'comfortable';
  /**
   * Options as data, drawn by the shared list view. Use either this or
   * `ListboxOption` children.
   */
  readonly options?: readonly ListboxItem[];
  /** The selected option's value when `options` is used. */
  readonly value?: string;
  /** Focus the list when a surrounding popup opens. */
  readonly autoFocus?: boolean;
  /**
   * With `options`, long lists render only the rows in view. `false` renders every row;
   * `{ minRows, overscan }` sets where windowing starts (100 rows by
   * default) and how many extra rows render beyond the view (6).
   */
  readonly virtualScroll?: VirtualScroll;
  readonly children?: ComponentChildren;
}

const listClasses = (
  variant: EditorListProps['variant'],
  spacing: EditorListProps['spacing'],
  preset: ClassPreset | undefined,
  className: string,
) =>
  `rv-editor-list${variant === 'plain' ? ' rv-editor-list--plain' : ''}${spacing === 'comfortable' ? ' rv-editor-list--comfortable' : ''} ${preset?.className ?? ''} ${className}`;

/** A plain label reads like ListboxOption text children. */
const itemContent = (item: ListboxItem) =>
  item.description === undefined ? (
    item.label
  ) : (
    <EditorListItemContent
      inheritPresetScope
      label={item.label}
      description={item.description}
    />
  );

/** Single-selection listbox with one keyboard/focus owner across editors. */
export function EditorList({
  children,
  preset,
  className = '',
  label,
  onSelect,
  listRef,
  variant = 'default',
  spacing = 'default',
  options,
  value,
  autoFocus,
  virtualScroll,
}: EditorListProps) {
  const tooltipRef = useSelectionListTooltips();
  const composed = useListboxChildren(onSelect);
  const { setList } = composed;
  const usesChildren = options === undefined;
  const ref = useCallback(
    (element: HTMLElement | null) => {
      tooltipRef(element);
      // The data-backed OptionList manages its own active descendant.
      setList(usesChildren ? element : null);
      if (typeof listRef === 'function') {
        listRef(element as HTMLDivElement);
      } else if (listRef) {
        listRef.current = element as HTMLDivElement;
      }
    },
    [tooltipRef, listRef, setList, usesChildren],
  );
  const classes = listClasses(variant, spacing, preset, className);
  if (options) {
    return (
      <ListboxOptions
        options={options}
        virtualScroll={virtualScroll}
        value={value}
        label={label}
        className={classes}
        autoFocus={autoFocus}
        listRef={ref}
        onSelect={onSelect}
        renderContent={itemContent}
      />
    );
  }
  return (
    <div
      ref={ref}
      class={classes}
      data-part="root"
      data-autofocus={autoFocus ? '' : undefined}
      role="listbox"
      aria-label={label}
      // The list is the Tab stop and names the active option.
      tabIndex={0}
      onKeyDown={composed.onKeyDown}
      onMouseDown={composed.onMouseDown}
    >
      {children}
    </div>
  );
}
export type EditorListItemProps = Omit<
  JSX.IntrinsicElements['button'],
  'value' | 'className'
> & {
  readonly preset?: ClassPreset;
  readonly value: string;
  readonly selected: boolean;
  readonly className?: string;
  readonly icon?: ComponentChildren;
  readonly label?: ComponentChildren;
  readonly description?: ComponentChildren;
  readonly contentClassNames?: EditorListItemContentProps['classNames'];
};
export function EditorListItem({
  preset,
  value,
  selected,
  icon,
  label,
  description,
  contentClassNames,
  children,
  className = '',
  ...props
}: EditorListItemProps) {
  return (
    <button
      {...props}
      type="button"
      role="option"
      data-editor-value={value}
      aria-selected={selected}
      // The list is the Tab stop; options never take focus.
      tabIndex={props.tabIndex ?? -1}
      class={`rv-editor-list__item${selected ? ' rv-editor-list__item--selected' : ''} ${preset?.className ?? ''} ${className}`}
      data-part="root"
      data-state={selected ? 'selected' : 'unselected'}
    >
      {label !== undefined ? (
        <EditorListItemContent
          inheritPresetScope
          icon={icon}
          label={label}
          description={description}
          classNames={contentClassNames}
        />
      ) : (
        children
      )}
    </button>
  );
}

export interface EditorListItemContentProps {
  /** Internal composition hook for EditorListItem. */
  readonly inheritPresetScope?: boolean;
  readonly preset?: ClassPreset;
  readonly className?: string;
  readonly icon?: ComponentChildren;
  readonly label: ComponentChildren;
  readonly description?: ComponentChildren;
  readonly classNames?: {
    readonly icon?: string;
    readonly copy?: string;
    readonly label?: string;
    readonly description?: string;
  };
}
/** Reusable row presentation; the enclosing list item owns selection and focus. */
export function EditorListItemContent({
  inheritPresetScope,
  preset,
  className = '',
  icon,
  label,
  description,
  classNames = {},
}: EditorListItemContentProps) {
  return (
    <span
      class={`rv-editor-list__content${icon ? '' : ' rv-editor-list__content--text'} ${preset?.className ?? ''} ${className}`}
      data-part="root"
      data-preset-scope={inheritPresetScope ? 'inherit' : undefined}
    >
      {icon && (
        <span
          class={`rv-editor-list__icon ${classNames.icon ?? ''}`}
          aria-hidden="true"
          data-part="icon"
        >
          {icon}
        </span>
      )}
      <span
        class={`rv-editor-list__copy ${classNames.copy ?? ''}`}
        data-part="copy"
      >
        <span
          class={`rv-editor-list__label ${classNames.label ?? ''}`}
          data-part="label"
        >
          {label}
        </span>
        {description !== undefined && (
          <span
            class={`rv-editor-list__description ${classNames.description ?? ''}`}
            data-part="description"
          >
            {description}
          </span>
        )}
      </span>
    </span>
  );
}
export function EditorListGroup({
  preset,
  label,
  children,
  className = '',
  labelClassName = '',
}: ShellProps & { readonly label: string; readonly labelClassName?: string }) {
  return (
    <div
      class={`rv-editor-list__group ${preset?.className ?? ''} ${className}`}
      data-part="root"
      role="group"
      aria-label={label}
    >
      <div
        class={`rv-editor-list__group-label ${labelClassName}`}
        data-part="label"
      >
        {label}
      </div>
      {children}
    </div>
  );
}
