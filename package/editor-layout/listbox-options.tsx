/** @jsxImportSource preact */
import { h, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { isComposing, optionIndexForKey } from '../option-list/navigation';
import type { VirtualScroll } from '../option-list/virtual-geometry';
import { OptionList } from '../option-list/option-list';
import { activeRowIndex, type ListRow } from '../option-list/rows';
import { createTypeahead } from '../option-list/typeahead';
import { createControlId } from '../core/control-id';

/**
 * One option of a Listbox given as data. For icons or custom markup, use
 * `ListboxOption` children instead.
 */
export interface ListboxItem {
  readonly value: string;
  /** Shown as the option's text; typing a name matches it. */
  readonly label: string;
  /** A second line under the label. */
  readonly description?: string;
  readonly disabled?: boolean;
}

export interface ListboxOptionsProps {
  readonly options: readonly ListboxItem[];
  readonly virtualScroll?: VirtualScroll;
  readonly value?: string;
  readonly label: string;
  readonly className: string;
  readonly autoFocus?: boolean;
  readonly listRef: (element: HTMLElement | null) => void;
  readonly onSelect: (value: string) => void;
  readonly renderContent: (item: ListboxItem) => ComponentChildren;
}

/**
 * Keys for data options. Selection follows the highlight, as it did when each
 * option took focus.
 */
function listboxKeys(
  rows: readonly ListRow<ListboxItem>[],
  active: number,
  typeahead: ReturnType<typeof createTypeahead>,
  choose: (index: number) => void,
) {
  return (event: KeyboardEvent) => {
    if (isComposing(event)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(active);
      return;
    }
    const next =
      optionIndexForKey(event.key, rows, active) ??
      typeahead(event, rows, active, (row) => row.data.label);
    if (next !== undefined) {
      event.preventDefault();
      if (next !== active) {
        choose(next);
      }
    }
  };
}

/** A Listbox drawn from data through the shared list view. */
export function ListboxOptions(props: ListboxOptionsProps) {
  const [id] = useState(() => createControlId('rv-listbox'));
  const [typeahead] = useState(() => createTypeahead());
  const [activeKey, setActiveKey] = useState<string>();
  const rows: ListRow<ListboxItem>[] = props.options.map((item) => ({
    key: item.value,
    data: item,
    disabled: item.disabled,
    selected: item.value === props.value,
  }));
  const active = activeRowIndex(rows, activeKey);
  const choose = (index: number) => {
    const row = rows[index];
    if (row && !row.disabled) {
      setActiveKey(row.key);
      props.onSelect(row.key);
    }
  };

  return (
    <OptionList
      id={id}
      virtualScroll={props.virtualScroll}
      tag="div"
      rowElement="button"
      label={props.label}
      className={props.className}
      listRef={props.listRef}
      rows={rows}
      activeIndex={active}
      focusable
      hoverActivates={false}
      containerAttributes={{
        'data-part': 'root',
        'data-autofocus': props.autoFocus ? '' : undefined,
      }}
      onKeyDown={listboxKeys(rows, active, typeahead, choose)}
      onSelect={(_, index) => choose(index)}
      onActiveChange={(index) => setActiveKey(rows[index]?.key)}
      renderRow={({ data, selected }) => ({
        className: `rv-editor-list__item${selected ? ' rv-editor-list__item--selected' : ''}`,
        attributes: {
          type: 'button',
          // As on ListboxOption, so the same styles and tests apply.
          disabled: data.disabled,
          'data-part': 'root',
          'data-editor-value': data.value,
          'data-state': selected ? 'selected' : 'unselected',
        },
        content: props.renderContent(data),
      })}
    />
  );
}
