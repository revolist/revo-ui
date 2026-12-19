import { Fragment, h, type ComponentChildren } from 'preact';
import { useCallback, useEffect, useId, useRef, useState } from 'preact/hooks';
import type { ClassPreset } from './presets/types';
import { Dialog } from './pickers';
import { SearchInput } from './search-input';
import { Button } from './controls';
import type { VirtualScroll } from './option-list/virtual-geometry';
import { OptionList, type ListRow } from './option-list/option-list';
import {
  isComposing,
  optionIndexForKey,
  revealOption,
} from './option-list/navigation';

/** Host-owned action displayed in the palette. */
export interface PaletteCommand {
  /** Unique action ID passed to onExecute. */
  id: string;
  /** Visible command text. */
  label: string;
  /** Supporting text that is also searchable. */
  description?: string;
  /** Whether this command can be executed. */
  disabled?: boolean;
  /** Additional searchable terms. */
  keywords?: readonly string[];
  /** Optional heading for a group of related commands. */
  group?: string;
  /** Optional decorative icon. */
  icon?: ComponentChildren;
  /** Display hint for a shortcut registered by the host. */
  shortcut?: string;
}

export type {
  VirtualScroll,
  VirtualScrollOptions,
} from './option-list/virtual-geometry';

export interface CommandPaletteProps {
  /** Whether the dialog is open. */
  open?: boolean;
  /** Localized dialog or inline palette title. */
  label: string;
  /** Localized search label and placeholder. */
  searchLabel: string;
  /** Localized close action. */
  closeLabel?: string;
  /** Localized empty-results message. */
  emptyLabel: string;
  /** Commands in display order. Commands with the same group appear together. */
  commands: readonly PaletteCommand[];
  /** Show a persistent inline command list. Dialog props are ignored in this mode. */
  inline?: boolean;
  /** Wrap arrow navigation at the beginning and end of the results. */
  loop?: boolean;
  /** Called when the dialog closes. */
  onClose?: () => void;
  /** Called when an enabled command is activated. */
  onExecute: (id: string) => void;
  /** Optional presentation preset. */
  preset?: ClassPreset;
  /**
   * Long lists without groups render only the rows in view. `false` renders every row;
   * `{ minRows, overscan }` sets where windowing starts (100 rows by
   * default) and how many extra rows render beyond the view (6).
   */
  virtualScroll?: VirtualScroll;
}

const CONTROL_KEYS: Record<string, string> = {
  n: 'ArrowDown',
  j: 'ArrowDown',
  p: 'ArrowUp',
  k: 'ArrowUp',
};

/** The navigation key an event stands for, including Control+N, J, P and K. */
function navigationKey(event: KeyboardEvent): string {
  const control = event.ctrlKey && !event.metaKey && !event.altKey;
  return (control && CONTROL_KEYS[event.key]) || event.key;
}

/** The first enabled command of the group before or after the active one. */
function commandInNextGroup(
  groups: Iterable<readonly PaletteCommand[]>,
  active: PaletteCommand,
  direction: 1 | -1,
): PaletteCommand | undefined {
  const starts = [...groups]
    .map((entries) => entries.find((command) => !command.disabled))
    .filter((command): command is PaletteCommand => !!command);
  const current = starts.findIndex((command) => command.group === active.group);
  return starts[current + direction];
}

/** Commands that match the query, by group in the order they first appear. */
function groupMatches(
  commands: CommandPaletteProps['commands'],
  query: string,
): Map<string, PaletteCommand[]> {
  const needle = query.trim().toLocaleLowerCase();
  const groups = new Map<string, PaletteCommand[]>();
  for (const command of commands) {
    const terms = [
      command.label,
      command.description ?? '',
      ...(command.keywords ?? []),
    ];
    if (terms.some((term) => term.toLocaleLowerCase().includes(needle))) {
      const key = command.group ?? '';
      const entries = groups.get(key);
      if (entries) {
        entries.push(command);
      } else {
        groups.set(key, [command]);
      }
    }
  }
  return groups;
}

/** Searchable commands for a modal or inline surface. The host executes commands. */
export function CommandPalette({
  open = false,
  label,
  searchLabel,
  closeLabel = 'Close',
  emptyLabel,
  commands,
  inline = false,
  loop = false,
  onClose,
  onExecute,
  preset,
  virtualScroll,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string>();
  const listId = useId();
  const results = useRef<HTMLElement | null>(null);
  const focusFrame = useRef<number>();
  const focusSearch = useCallback((element: HTMLInputElement | null) => {
    if (focusFrame.current !== undefined)
      cancelAnimationFrame(focusFrame.current);
    if (element)
      focusFrame.current = requestAnimationFrame(() => {
        if (element.isConnected) element.focus();
      });
  }, []);

  useEffect(() => {
    if (!open && !inline) {
      setQuery('');
      setActiveId(undefined);
    }
  }, [open, inline]);

  const groups = groupMatches(commands, query);
  const matches = Array.from(groups.values()).flat();
  const enabled = matches.filter((command) => !command.disabled);
  const active =
    enabled.find((command) => command.id === activeId) ?? enabled[0];
  const optionId = (index: number) => `${listId}-option-${index}`;
  const selected = active ? optionId(matches.indexOf(active)) : undefined;

  useEffect(() => {
    const list = results.current;
    const focused = list?.ownerDocument.activeElement;
    if (focused?.getAttribute('aria-controls') === listId) {
      revealOption(list, selected);
    }
  }, [selected, listId]);

  function execute(command: PaletteCommand) {
    if (command.disabled) return;
    onExecute(command.id);
    if (!inline) onClose?.();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!active || isComposing(event)) {
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      execute(active);
      return;
    }
    const key = navigationKey(event);
    const current = matches.indexOf(active);
    const index = optionIndexForKey(key, matches, current, loop);
    if (index === undefined) {
      return;
    }
    event.preventDefault();
    const jumps = event.altKey && (key === 'ArrowDown' || key === 'ArrowUp');
    const next = jumps
      ? commandInNextGroup(
          groups.values(),
          active,
          key === 'ArrowDown' ? 1 : -1,
        )
      : matches[index];
    if (next) {
      setActiveId(next.id);
    }
  }

  const rows: ListRow<PaletteCommand>[] = matches.map((command) => ({
    key: command.id,
    data: command,
    disabled: command.disabled,
    // In a combobox the highlighted option is the selected one.
    selected: command === active,
    group: command.group || undefined,
  }));

  const content = (
    <div
      class={`rv-command-palette${inline ? ` rv-command-inline ${preset?.className ?? ''}` : ''}`}
      data-part="root"
    >
      <SearchInput
        aria-label={searchLabel}
        placeholder={searchLabel}
        role="combobox"
        type="text"
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={matches.length > 0}
        aria-activedescendant={selected}
        inputRef={inline ? undefined : focusSearch}
        onKeyDown={handleKeyDown}
        value={query}
        onValueChange={(value) => {
          setQuery(value);
          setActiveId(undefined);
        }}
      />
      <OptionList
        id={listId}
        virtualScroll={virtualScroll}
        tag="div"
        rowElement={Button}
        className="rv-command-list"
        listRef={results}
        label={label}
        rows={rows}
        activeIndex={active ? matches.indexOf(active) : -1}
        hoverActivates={false}
        containerAttributes={{ 'data-part': 'results' }}
        onSelect={(row) => execute(row.data)}
        onActiveChange={() => {}}
        renderGroup={(group, options) => (
          <div
            class="rv-command-group"
            key={group}
            role="group"
            aria-label={group}
          >
            <div class="rv-command-heading" aria-hidden="true">
              {group}
            </div>
            {options}
          </div>
        )}
        renderRow={({ data: command }) => ({
          attributes: {
            'data-part': 'option',
            variant: 'ghost',
            disabled: command.disabled,
            onMouseDown: (event: MouseEvent) => event.preventDefault(),
          },
          content: (
            <Fragment>
              {command.icon && (
                <span class="rv-command-icon" aria-hidden="true">
                  {command.icon}
                </span>
              )}
              <span class="rv-command-copy">
                {command.label}
                {command.description && <small>{command.description}</small>}
              </span>
              {command.shortcut && (
                <kbd class="rv-keycap">{command.shortcut}</kbd>
              )}
            </Fragment>
          ),
        })}
      />
      <p class="rv-command-status" role="status">
        {matches.length ? '' : emptyLabel}
      </p>
    </div>
  );
  return inline ? (
    content
  ) : (
    <Dialog
      open={open}
      title={label}
      closeLabel={closeLabel}
      onClose={() => onClose?.()}
      preset={preset}
    >
      {content}
    </Dialog>
  );
}
