/** @jsxImportSource preact */
import { h } from 'preact';
import { useState } from 'preact/hooks';
import type { ClassPreset } from '../presets/types';
import { SvgIcon, chevronDownIcon } from '../icons';
import { isComposing, optionIndexForKey } from '../option-list/navigation';
import { OptionList } from '../option-list/option-list';
import type { VirtualScroll } from '../option-list/virtual-geometry';
import { activeRowIndex, type ListRow } from '../option-list/rows';
import { createTypeahead } from '../option-list/typeahead';
import { createControlId } from '../core/control-id';

/** One uniquely identified node in a tree. Children are provided by the host. */
export type {
  VirtualScroll,
  VirtualScrollOptions,
} from '../option-list/virtual-geometry';

export interface TreeNode {
  id: string;
  label: string;
  disabled?: boolean;
  children?: readonly TreeNode[];
}

export interface TreeProps {
  /** Root nodes in display order. */
  nodes: readonly TreeNode[];
  /** Accessible name for the tree. */
  label: string;
  /** Controlled selected node ID. */
  value?: string;
  /** Initially selected node ID when uncontrolled. */
  defaultValue?: string;
  /** Controlled IDs of expanded branches. */
  expanded?: readonly string[];
  /** Initially expanded branch IDs when uncontrolled. */
  defaultExpanded?: readonly string[];
  /** Called after an enabled node is selected. */
  onValueChange?: (id: string) => void;
  /** Called with expanded branch IDs after disclosure changes. */
  onExpandedChange?: (ids: string[]) => void;
  /** Optional shared presentation preset. */
  preset?: ClassPreset;
  /** Additional root class names. */
  className?: string;
  /**
   * Long lists render only the rows in view. `false` renders every row;
   * `{ minRows, overscan }` sets where windowing starts (100 rows by
   * default) and how many extra rows render beyond the view (6).
   */
  virtualScroll?: VirtualScroll;
}

interface TreeRowData {
  readonly node: TreeNode;
  readonly parent?: string;
}

/** The visible nodes as flat rows: open branches show their children. */
function treeRows(
  nodes: readonly TreeNode[],
  open: readonly string[],
  selected: string | undefined,
): ListRow<TreeRowData>[] {
  const rows: ListRow<TreeRowData>[] = [];
  const visit = (items: readonly TreeNode[], level: number, parent?: string) =>
    items.forEach((node, index) => {
      const branch = !!node.children?.length;
      rows.push({
        key: node.id,
        data: { node, parent },
        disabled: node.disabled,
        selected: node.id === selected,
        level,
        expanded: branch ? open.includes(node.id) : undefined,
        setSize: items.length,
        posInSet: index + 1,
      });
      if (branch && open.includes(node.id))
        visit(node.children!, level + 1, node.id);
    });
  visit(nodes, 1);
  return rows;
}

/** The nearest enabled ancestor of a row, for ArrowLeft. */
function enabledAncestor(rows: readonly ListRow<TreeRowData>[], index: number) {
  let parent = rows[index].data.parent;
  while (parent) {
    const row = rows.find((item) => item.key === parent);
    if (!row?.disabled) break;
    parent = row.data.parent;
  }
  return rows.findIndex((row) => row.key === parent);
}

/** First enabled direct child; skip the descendants of disabled children. */
function firstEnabledChild(
  rows: readonly ListRow<TreeRowData>[],
  index: number,
) {
  const parent = rows[index];
  for (let childIndex = index + 1; childIndex < rows.length; childIndex++) {
    const child = rows[childIndex];
    if ((child.level ?? 1) <= (parent.level ?? 1)) {
      break;
    }
    if (child.data.parent === parent.key && !child.disabled) {
      return childIndex;
    }
  }
  return -1;
}

/** Hierarchical, single-selection tree with keyboard navigation. */
export function Tree({
  nodes,
  label,
  value,
  defaultValue,
  expanded,
  defaultExpanded = [],
  onValueChange,
  onExpandedChange,
  preset,
  className = '',
  virtualScroll,
}: TreeProps) {
  const [id] = useState(() => createControlId('rv-tree'));
  const [localValue, setLocalValue] = useState(defaultValue);
  const [localExpanded, setLocalExpanded] =
    useState<readonly string[]>(defaultExpanded);
  const open = expanded ?? localExpanded;
  const selected = value ?? localValue;
  const [activeKey, setActiveKey] = useState<string>();
  const [typeahead] = useState(() => createTypeahead());
  const rows = treeRows(nodes, open, selected);
  const active = activeRowIndex(rows, activeKey);

  const toggle = (node: string, next: boolean) => {
    const ids = next
      ? [...new Set([...open, node])]
      : open.filter((item) => item !== node);
    if (expanded === undefined) setLocalExpanded(ids);
    onExpandedChange?.(ids);
  };
  const select = (node: TreeNode) => {
    if (!node.disabled) {
      if (value === undefined) setLocalValue(node.id);
      onValueChange?.(node.id);
    }
  };
  const moveTo = (index: number) => {
    if (index >= 0 && !rows[index].disabled) {
      setActiveKey(rows[index].key);
    }
  };

  /** Right opens a branch, then moves into it; Left closes, then moves out. */
  const disclosureKey = (key: string, row: ListRow<TreeRowData>) => {
    if (key === 'ArrowRight' && row.expanded === false) {
      toggle(row.key, true);
    } else if (key === 'ArrowRight' && row.expanded) {
      moveTo(firstEnabledChild(rows, active));
    } else if (key === 'ArrowLeft' && row.expanded) {
      toggle(row.key, false);
    } else if (key === 'ArrowLeft') {
      moveTo(enabledAncestor(rows, active));
    } else {
      return false;
    }
    return true;
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isComposing(event)) {
      return;
    }
    const row = rows[active];
    if (!row) return;
    // Space selects even right after typing, before type-ahead sees it.
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(row.data.node);
      return;
    }
    const next =
      optionIndexForKey(event.key, rows, active, false) ??
      typeahead(event, rows, active, (item) => item.data.node.label);
    if (next !== undefined) moveTo(next);
    else if (!disclosureKey(event.key, row)) return;
    event.preventDefault();
  };

  return (
    <OptionList
      id={id}
      virtualScroll={virtualScroll}
      role="tree"
      tag="div"
      label={label}
      className={`rv-tree ${preset?.className ?? ''} ${className}`}
      rows={rows}
      activeIndex={active}
      focusable
      hoverActivates={false}
      containerAttributes={{ 'data-part': 'root' }}
      onKeyDown={handleKeyDown}
      onActiveChange={moveTo}
      onSelect={({ key, data }) => {
        if (!data.node.disabled) {
          setActiveKey(key);
          select(data.node);
        }
      }}
      renderRow={({ data: { node }, level, expanded: isOpen, key }) => ({
        className: 'rv-tree-item',
        attributes: {
          'data-part': 'item',
          style: { '--rv-tree-level': (level ?? 1) - 1 },
        },
        content: (
          <>
            <span
              class="rv-tree-disclosure"
              aria-hidden="true"
              onClick={(event) => {
                if (isOpen !== undefined && !node.disabled) {
                  event.stopPropagation();
                  setActiveKey(key);
                  toggle(key, !isOpen);
                }
              }}
            >
              {isOpen !== undefined && (
                <SvgIcon svg={chevronDownIcon} size={10} />
              )}
            </span>
            <span data-part="label">{node.label}</span>
          </>
        ),
      })}
    />
  );
}
