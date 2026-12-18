/** @jsxImportSource preact */
import type { ComponentChildren, JSX, RefObject } from 'preact';
import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useKeyboardHighlight } from './keyboard-highlight.hook';
import { revealOption, type ListOption } from './navigation';

export interface OptionListRow {
  readonly className?: string;
  /** Extra attributes; the list owns the id, role, states and events. */
  readonly attributes?: JSX.HTMLAttributes<HTMLLIElement> &
    Record<`data-${string}`, string | undefined>;
  readonly content: ComponentChildren;
}

export interface OptionListProps<Option extends ListOption> {
  readonly id: string;
  readonly label?: string;
  readonly className?: string;
  readonly listRef?: RefObject<HTMLUListElement>;
  readonly options: readonly Option[];
  /** The highlighted option, or -1. The host owns the keys that move it. */
  readonly activeIndex: number;
  readonly multiple?: boolean;
  readonly busy?: boolean;
  readonly optionKey: (option: Option, index: number) => string;
  readonly isSelected: (option: Option) => boolean;
  readonly onSelect: (option: Option) => void;
  readonly onActiveChange: (index: number) => void;
  readonly renderRow: (
    option: Option,
    state: { readonly selected: boolean; readonly active: boolean },
  ) => OptionListRow;
}

/** The list element as state, so hooks see it once it mounts. */
function useMountedElement(ref: RefObject<HTMLUListElement>) {
  const [element, setElement] = useState<HTMLUListElement | null>(null);
  const setRef = useCallback(
    (list: HTMLUListElement | null) => {
      ref.current = list;
      setElement(list);
    },
    [ref],
  );
  return [element, setRef] as const;
}

const joinClasses = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(' ');

/**
 * The listbox shared by controls that highlight an option before choosing it.
 * Hosts own the keyboard, the selection and what a row shows.
 */
export function OptionList<Option extends ListOption>(
  props: OptionListProps<Option>,
) {
  const { id, activeIndex } = props;
  const ownRef = useRef<HTMLUListElement>(null);
  const listRef = props.listRef ?? ownRef;
  const [element, setListRef] = useMountedElement(listRef);
  const keyboard = useKeyboardHighlight(element);
  const activeId = activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined;

  // Following the pointer as well would scroll rows away from under it.
  useLayoutEffect(() => {
    if (keyboard) {
      revealOption(listRef.current, activeId);
    }
  }, [activeId, keyboard]);

  return (
    <ul
      ref={setListRef}
      className={props.className}
      role="listbox"
      id={id}
      aria-label={props.label}
      aria-multiselectable={props.multiple}
      aria-activedescendant={activeId}
      aria-busy={props.busy}
      tabIndex={-1}
    >
      {props.options.map((option, index) => {
        const selected = props.isSelected(option);
        const active = activeIndex === index;
        const row = props.renderRow(option, { selected, active });
        return (
          <li
            key={props.optionKey(option, index)}
            {...row.attributes}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={selected}
            aria-disabled={option.disabled}
            tabIndex={-1}
            className={joinClasses(
              row.className,
              selected && 'selected',
              active && 'focused',
              active && keyboard && 'focus-visible',
              option.disabled && 'disabled',
            )}
            onClick={() => props.onSelect(option)}
            // Scrolling or opening under a resting pointer also fires
            // mouseenter; only real movement may take over the highlight.
            onMouseMove={() => {
              if (!active && !option.disabled) {
                props.onActiveChange(index);
              }
            }}
          >
            {row.content}
          </li>
        );
      })}
    </ul>
  );
}
