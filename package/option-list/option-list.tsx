/** @jsxImportSource preact */
import { h } from 'preact';
import type {
  ComponentChildren,
  ComponentType,
  JSX,
  Ref,
  RefObject,
} from 'preact';
import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useKeyboardHighlight } from './keyboard-highlight.hook';
import { revealOption } from './navigation';
import type { ListRow } from './rows';
import { virtualScrollSettings, type VirtualScroll } from './virtual-geometry';
import { useVirtualRows, type VirtualRows } from './virtual-rows';

export type { ListRow } from './rows';

export interface OptionListRow {
  readonly className?: string;
  /** Extra attributes; the list owns the id, role, states and events. */
  readonly attributes?: JSX.HTMLAttributes<HTMLElement> &
    Record<string, unknown>;
  readonly content: ComponentChildren;
}

export interface RowState {
  readonly selected: boolean;
  readonly active: boolean;
  /** The keyboard moved the highlight here, so the row shows a focus ring. */
  readonly keyboard: boolean;
}

export interface OptionListProps<T> {
  readonly id: string;
  readonly label?: string;
  readonly className?: string;
  readonly listRef?: Ref<HTMLElement>;
  readonly rows: readonly ListRow<T>[];
  /** The highlighted row, or -1. The host owns the keys that move it. */
  readonly activeIndex: number;
  /** `tree` gives rows the treeitem role and their level and expansion. */
  readonly role?: 'listbox' | 'tree';
  readonly tag?: 'ul' | 'div';
  /** The row element: a tag, or a component such as Button. */
  readonly rowElement?: string | ComponentType<any>;
  /**
   * A list that takes focus itself is a Tab stop. Others leave focus on a
   * field that points at the active row.
   */
  readonly focusable?: boolean;
  /** Move the highlight with the pointer, as menus and dropdowns do. */
  readonly hoverActivates?: boolean;
  /** Add the `selected`, `focused` and `disabled` classes dropdowns style. */
  readonly stateClasses?: boolean;
  readonly multiple?: boolean;
  readonly busy?: boolean;
  /** Render only the rows in view for long lists; see `VirtualScroll`. */
  readonly virtualScroll?: VirtualScroll;
  readonly containerAttributes?: JSX.HTMLAttributes<HTMLElement> &
    Record<string, unknown>;
  readonly onKeyDown?: (event: KeyboardEvent) => void;
  readonly onSelect: (row: ListRow<T>, index: number) => void;
  readonly onActiveChange: (index: number) => void;
  readonly renderRow: (row: ListRow<T>, state: RowState) => OptionListRow;
  /** Wraps the rows of one group, such as with a heading. */
  readonly renderGroup?: (
    group: string,
    rows: ComponentChildren,
  ) => ComponentChildren;
}

/** The list element as state, so hooks see it once it mounts. */
function useMountedElement(
  ref: Ref<HTMLElement> | undefined,
  own: RefObject<HTMLElement>,
) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const setRef = useCallback(
    (list: HTMLElement | null) => {
      own.current = list;
      if (typeof ref === 'function') {
        ref(list);
      } else if (ref) {
        ref.current = list;
      }
      setElement(list);
    },
    [ref],
  );
  return [element, setRef] as const;
}

const joinClasses = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(' ') || undefined;

export const rowId = (listId: string, index: number) =>
  `${listId}-option-${index}`;

/** Runs of consecutive rows that share a group, in order. */
function groupRuns<T>(rows: readonly ListRow<T>[]) {
  const runs: { group?: string; start: number; end: number }[] = [];
  rows.forEach((row, index) => {
    const last = runs.at(-1);
    if (last && last.group === row.group) {
      last.end = index + 1;
    } else {
      runs.push({ group: row.group, start: index, end: index + 1 });
    }
  });
  return runs;
}

/**
 * The list view shared by every list control. Focus stays on the list or on
 * a field that controls it; `aria-activedescendant` names the active row.
 * Hosts own the keys, the selection and what a row shows.
 */
export function OptionList<T>(props: OptionListProps<T>) {
  const { id, activeIndex, rows } = props;
  const listRef = useRef<HTMLElement>(null);
  const [element, setListRef] = useMountedElement(props.listRef, listRef);
  const keyboard = useKeyboardHighlight(element);
  const activeId =
    activeIndex >= 0 && activeIndex < rows.length
      ? rowId(id, activeIndex)
      : undefined;
  // Grouped rows sit under headings, so their positions are not uniform.
  const virtual = useVirtualRows({
    list: element,
    count: rows.length,
    // Headings between grouped rows break the even spacing a window needs.
    settings:
      props.renderGroup && rows.some((row) => row.group)
        ? undefined
        : virtualScrollSettings(props.virtualScroll),
    active: activeIndex,
  });

  // Following the pointer as well would scroll rows away from under it.
  useLayoutEffect(() => {
    if (!keyboard) {
      return;
    }
    if (virtual) {
      virtual.reveal(activeIndex);
    } else {
      revealOption(listRef.current, activeId);
    }
  }, [activeId, keyboard]);

  const renderRows = (start: number, end: number) =>
    rows
      .slice(start, end)
      .map((row, offset) => renderOne(props, row, start + offset, keyboard));

  const Tag = props.tag ?? 'ul';
  return (
    <Tag
      {...props.containerAttributes}
      ref={setListRef}
      className={props.className}
      role={props.role ?? 'listbox'}
      id={id}
      aria-label={props.label}
      aria-multiselectable={props.multiple}
      aria-activedescendant={activeId}
      aria-busy={props.busy}
      tabIndex={props.focusable ? 0 : -1}
      onKeyDown={props.onKeyDown}
      onMouseDown={props.focusable ? keepFocusOnList : undefined}
    >
      {virtual
        ? renderWindow(virtual, rows.length, props.tag, renderRows)
        : groupRuns(rows).map(({ group, start, end }) =>
            group && props.renderGroup
              ? props.renderGroup(group, renderRows(start, end))
              : renderRows(start, end),
          )}
    </Tag>
  );
}

/** Rows must not take focus from the list when clicked. */
function keepFocusOnList(event: MouseEvent) {
  if ((event.target as Element).closest('[data-row]')) {
    event.preventDefault();
    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
  }
}

/** Stands for rows that are not rendered, so the scroll height stays true. */
function spacer(key: string, height: number, tag: 'ul' | 'div' | undefined) {
  if (height <= 0) {
    return null;
  }
  return h(tag === 'div' ? 'div' : 'li', {
    key,
    role: 'presentation',
    'aria-hidden': 'true',
    'data-spacer': '',
    className: 'rv-option-list__spacer',
    style: { height: `${height}px` },
  });
}

/** The rendered spans of a long list with spacers for the rows between. */
function renderWindow(
  virtual: VirtualRows,
  count: number,
  tag: 'ul' | 'div' | undefined,
  renderRows: (start: number, end: number) => ComponentChildren,
) {
  let next = 0;
  const children: ComponentChildren[] = [];
  // Positional keys keep each spacer element as the window moves.
  virtual.spans.forEach(({ start, end }, index) => {
    children.push(
      spacer(`spacer-${index}`, virtual.spacerHeight(start - next), tag),
      renderRows(start, end),
    );
    next = end;
  });
  children.push(spacer('spacer-end', virtual.spacerHeight(count - next), tag));
  return children;
}

/** The row's classes; `legacy` adds the state classes dropdowns style. */
function rowClasses(
  view: OptionListRow,
  state: RowState,
  legacy: false | undefined | { disabled?: boolean },
) {
  return joinClasses(
    view.className,
    !!legacy && state.selected && 'selected',
    !!legacy && state.active && 'focused',
    state.keyboard && 'focus-visible',
    !!legacy && legacy.disabled && 'disabled',
  );
}

/** The ARIA states of one row. */
function rowAria<T>(props: OptionListProps<T>, row: ListRow<T>, index: number) {
  const tree = props.role === 'tree';
  return {
    role: tree ? 'treeitem' : 'option',
    'aria-selected': !!row.selected,
    // Trees omit false, as they did before they used this view.
    'aria-disabled': tree ? row.disabled || undefined : row.disabled,
    'aria-level': row.level,
    'aria-expanded': row.expanded,
    'aria-setsize': row.setSize ?? props.rows.length,
    'aria-posinset': row.posInSet ?? index + 1,
  };
}

function renderOne<T>(
  props: OptionListProps<T>,
  row: ListRow<T>,
  index: number,
  keyboard: boolean,
) {
  const active = props.activeIndex === index;
  const selected = !!row.selected;
  const state = { selected, active, keyboard: active && keyboard };
  const view = props.renderRow(row, state);
  const Row = props.rowElement ?? (props.tag === 'div' ? 'div' : 'li');
  const legacy = props.stateClasses ?? false;
  return h(
    Row,
    {
      key: row.key,
      ...view.attributes,
      id: rowId(props.id, index),
      'data-row': '',
      ...rowAria(props, row, index),
      tabIndex: -1,
      className: rowClasses(view, state, legacy && { disabled: row.disabled }),
      onClick: (event: MouseEvent) => {
        (view.attributes?.onClick as ((e: MouseEvent) => void) | undefined)?.(
          event,
        );
        if (!event.defaultPrevented) {
          props.onSelect(row, index);
        }
      },
      // Scrolling or opening under a resting pointer also fires mouseenter;
      // only real movement may take over the highlight.
      onMouseMove:
        props.hoverActivates === false
          ? undefined
          : () => {
              if (!active && !row.disabled) {
                props.onActiveChange(index);
              }
            },
    },
    view.content,
  );
}
