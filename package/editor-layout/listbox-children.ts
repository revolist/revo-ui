import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { createControlId } from '../core/control-id';
import { useKeyboardHighlight } from '../option-list/keyboard-highlight.hook';
import {
  isComposing,
  optionIndexForKey,
  revealOption,
} from '../option-list/navigation';
import { activeRowIndex, type ListRow } from '../option-list/rows';
import { createTypeahead } from '../option-list/typeahead';

const OPTION = '[data-editor-value]';

const labelOf = (option: HTMLElement) =>
  (option.querySelector('[data-part="label"]') ?? option).textContent ?? '';

/**
 * Child options as rows. Frameworks mount those children themselves, so the
 * DOM is the only place their values, states and labels can be read.
 */
function domRows(list: HTMLElement | null): ListRow<HTMLButtonElement>[] {
  const options = list?.querySelectorAll<HTMLButtonElement>(OPTION) ?? [];
  return Array.from(options, (option) => ({
    key: option.dataset.editorValue!,
    data: option,
    disabled:
      option.disabled || option.getAttribute('aria-disabled') === 'true',
    selected: option.getAttribute('aria-selected') === 'true',
  }));
}

/** Names the active option and rings it while the keyboard is in use. */
function markActive(
  list: HTMLElement,
  rows: readonly ListRow<HTMLButtonElement>[],
  active: number,
  ids: { prefix: string; keyboard: boolean },
) {
  rows.forEach(({ data: option }, index) => {
    option.id ||= `${ids.prefix}-option-${index}`;
    option.classList.toggle('focus-visible', ids.keyboard && index === active);
  });
  const option = rows[active]?.data;
  if (option) {
    list.setAttribute('aria-activedescendant', option.id);
  } else {
    list.removeAttribute('aria-activedescendant');
  }
  if (ids.keyboard) {
    revealOption(list, option?.id);
  }
}

/** Calls `update` whenever options change without this list rendering. */
function useOptionObserver(list: HTMLElement | null, update: () => void) {
  useLayoutEffect(() => {
    if (!list) {
      return;
    }
    const observer = new MutationObserver(update);
    observer.observe(list, {
      childList: true,
      subtree: true,
      attributeFilter: ['aria-selected', 'disabled', 'aria-disabled'],
    });
    return () => observer.disconnect();
  });
}

/**
 * Keys for a Listbox whose options are child components. The list keeps
 * focus and names the active option.
 */
export function useListboxChildren(onSelect: (value: string) => void) {
  // The ref serves handlers at once; the state lets hooks see the element.
  const listRef = useRef<HTMLElement | null>(null);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const setList = useCallback((list: HTMLElement | null) => {
    listRef.current = list;
    setElement(list);
  }, []);
  const [typeahead] = useState(() => createTypeahead());
  const [prefix] = useState(() => createControlId('rv-listbox'));
  const activeKey = useRef<string>();
  const keyboard = useKeyboardHighlight(element);

  const mark = () => {
    const list = listRef.current;
    if (list) {
      const rows = domRows(list);
      markActive(list, rows, activeRowIndex(rows, activeKey.current), {
        prefix,
        keyboard,
      });
    }
  };
  useLayoutEffect(mark);
  useOptionObserver(element, mark);

  const onKeyDown = (event: KeyboardEvent) => {
    if (isComposing(event)) {
      return;
    }
    const rows = domRows(listRef.current);
    const current = activeRowIndex(rows, activeKey.current);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      rows[current]?.data.click();
      return;
    }
    const next =
      optionIndexForKey(event.key, rows, current) ??
      typeahead(event, rows, current, (row) => labelOf(row.data));
    if (next === undefined || !rows[next]) {
      return;
    }
    event.preventDefault();
    if (next !== current) {
      activeKey.current = rows[next].key;
      // Selection follows the highlight, as it did when options took focus.
      onSelect(rows[next].key);
      mark();
    }
  };
  const onMouseDown = (event: MouseEvent) => {
    const list = listRef.current;
    const option = (event.target as Element).closest<HTMLElement>(OPTION);
    if (option && list?.contains(option)) {
      // Options must not take focus from the list.
      event.preventDefault();
      activeKey.current = option.dataset.editorValue;
      list.focus({ preventScroll: true });
      mark();
    }
  };
  return { setList, onKeyDown, onMouseDown };
}
