/** @jsxRuntime automatic */
/** @jsxImportSource preact */
import type { ClassPreset } from '../presets/types';
import { Fragment, h, type ComponentChildren, type RefObject } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'preact/compat';
import type { DropdownConfig, DropdownOption } from './dropdown.types';
import { useSelectionListTooltips } from '../core/selection-list-tooltips';
import {
  closesOptionList,
  isComposing,
  isTextFieldKey,
  revealOption,
} from '../option-list/navigation';
import { isCharacterKey } from '../option-list/typeahead';
import { OptionList } from '../option-list/option-list';
import type { VirtualScroll } from '../option-list/virtual-geometry';
import { useDropdownService } from './dropdown.service';
import { ButtonControl as Button } from '../native-control';
import { SearchInput } from '../search-input';
import { nextPopupControl } from './popup-controls';
import type { RemoteDropdownState, DropdownRemoteText } from './remote';

export type DropdownRemoteControls<T> = RemoteDropdownState<T> & {
  text: DropdownRemoteText;
  search: (query: string) => void;
  loadMore: () => void;
  retry: () => void;
};
export function DropdownRemoteStatus<T>({
  remote,
}: {
  remote?: DropdownRemoteControls<T>;
}) {
  return (
    <>
      {remote?.loading && <div role="status">{remote.text.loading}</div>}
      {remote?.error && (
        <div role="alert">
          {remote.text.error}{' '}
          <Button onClick={remote.retry}>{remote.text.retry}</Button>
        </div>
      )}
    </>
  );
}
export function DropdownRemoteMore<T>({
  remote,
}: {
  remote?: DropdownRemoteControls<T>;
}) {
  return remote?.hasMore ? (
    <Button disabled={remote.loading} onClick={remote.loadMore}>
      {remote.text.loadMore}
    </Button>
  ) : null;
}
export { revealOption as revealDropdownOption };

// DropdownContent component - Contains the options, search, etc.
type DropdownContentProps<T = any> = {
  options: DropdownOption<T>[];
  filteredOptions: DropdownOption<T>[];
  multiSelect: boolean;
  focusedIndex: number;
  selectedOptions: DropdownOption<T>[];
  onKeyDown: (e: KeyboardEvent) => void;
  onSelect: (option: DropdownOption<T>) => void;
  onFocusChange: (index: number) => void;
  renderOption?: (
    h: any,
    option: DropdownOption<T>,
    isSelected: boolean,
  ) => ComponentChildren;
  renderNoResults?: (h: any) => ComponentChildren;
  dropdownListRef: RefObject<HTMLUListElement>;
  theme?: string | null;
  optionIdPrefix: string;
  listboxLabel?: string;
  loading?: boolean;
  createOption?: DropdownOption<T>;
  virtualScroll?: VirtualScroll;
};
// DropdownPopupContent component that includes the service
export function DropdownPopupContent<T = any>({
  preset,
  options,
  selectedValues,
  remote,
  value,
  onChange,
  config,
  multiSelect,
  search,
  searchPlaceholder,
  listboxId,
  searchId,
  renderOption,
  renderNoResults,
  onClose,
  onDismiss = () => onClose(false),
  onTabNavigation,
  triggerKeyHandler,
  theme,
}: {
  preset?: ClassPreset;
  options: DropdownOption<T>[];
  selectedValues?: DropdownOption<T>[];
  remote?: DropdownRemoteControls<T>;
  value: T | T[] | undefined;
  onChange: (value: T | T[]) => void;
  config: DropdownConfig<T>;
  multiSelect: boolean;
  search: boolean;
  searchPlaceholder: string;
  listboxId: string;
  searchId: string;
  renderOption?: (
    h: any,
    option: DropdownOption<T>,
    isSelected: boolean,
  ) => ComponentChildren;
  renderNoResults?: (h: any) => ComponentChildren;
  onClose: (focusNext?: boolean) => void;
  /** Closes from the keyboard and returns focus to the trigger. */
  onDismiss?: () => void;
  onTabNavigation?: () => void;
  /** Receives the popup keyboard handler while the trigger retains focus. */
  triggerKeyHandler?: { current: ((event: KeyboardEvent) => void) | null };
  theme?: string | null;
}) {
  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const dropdownListRef = useRef<HTMLUListElement>(null);
  const revealActiveOption = useRef(true);

  // Use the dropdown service
  const {
    searchValue,
    focusedIndex,
    selectedOptions,
    filteredOptions,
    handleSelect,
    handleKeyDown,
    handleSearchChange,
    setFocusedIndex,
  } = useDropdownService(
    options,
    value,
    onChange,
    config,
    onClose,
    remote && { selected: selectedValues ?? [], search: remote.search },
  );
  const activeOptionId =
    focusedIndex >= 0 &&
    focusedIndex < filteredOptions.length &&
    !filteredOptions[focusedIndex].disabled
      ? `${listboxId}-option-${focusedIndex}`
      : undefined;

  useLayoutEffect(() => {
    const list = dropdownListRef.current;
    if (!revealActiveOption.current || !list || !activeOptionId) return;
    revealActiveOption.current = false;
    revealOption(list, activeOptionId);
  });

  const tooltipRef = useSelectionListTooltips();
  const setListboxRef = useCallback(
    (element: HTMLDivElement | null) => {
      listboxRef.current = element;
      tooltipRef(element);
    },
    [tooltipRef],
  );

  const focusField = () =>
    (searchInputRef.current ?? dropdownListRef.current)?.focus({
      preventScroll: true,
    });

  const handleTab = (event: KeyboardEvent) => {
    const popup = listboxRef.current!;
    const target = event.target as Element;
    const field = searchInputRef.current ?? dropdownListRef.current!;
    const from = popup.contains(target) ? target : field;
    const control = nextPopupControl(popup, from, event.shiftKey);
    if (!control && config.nativeTabNavigation && onTabNavigation) {
      onTabNavigation();
      return;
    }
    event.preventDefault();
    if (control) {
      control.focus();
    } else if (config.closeOnTab) {
      onClose(true);
    }
  };

  /** Buttons beside the options keep their own keys. */
  const isOtherControl = (target: Element) => {
    const control = target.closest('button, a, input, select, textarea');
    return (
      !!control &&
      control !== searchInputRef.current &&
      !!listboxRef.current?.contains(control) &&
      !dropdownListRef.current?.contains(control)
    );
  };

  const handlePopupKeyDown = (event: KeyboardEvent) => {
    // Open menus own their keys; the grid must not start another editor.
    event.stopPropagation();
    if (isComposing(event)) {
      return;
    }
    if (event.key === 'Tab') {
      handleTab(event);
    } else if (closesOptionList(event)) {
      event.preventDefault();
      onDismiss();
    } else if (
      !isTextFieldKey(event) &&
      !isOtherControl(event.target as Element)
    ) {
      handleKeyDown(event);
    }
  };

  useLayoutEffect(() => {
    if (!triggerKeyHandler) return;
    const handle = (event: KeyboardEvent) => {
      focusField();
      // The browser types this character into the search field just focused.
      if (search && event.key !== ' ' && isCharacterKey(event)) {
        event.stopPropagation();
        return;
      }
      handlePopupKeyDown(event);
    };
    triggerKeyHandler.current = handle;
    return () => {
      if (triggerKeyHandler.current === handle)
        triggerKeyHandler.current = null;
    };
  });

  /** Retry and Load more disappear once used, so focus returns to the field. */
  const remoteControls = remote && {
    ...remote,
    retry: () => {
      focusField();
      remote.retry();
    },
    loadMore: () => {
      focusField();
      remote.loadMore();
    },
  };

  // Move focus as early as possible and retry after top-layer positioning.
  useLayoutEffect(() => {
    if (!config.autoFocus) {
      return;
    }

    const focusDropdown = () => {
      const popup = listboxRef.current;
      const field = search ? searchInputRef.current : dropdownListRef.current;
      const focused = popup?.ownerDocument.activeElement;
      // A quick Tab may already have moved on to Retry or Load more.
      if (focused && focused !== field && popup?.contains(focused)) {
        return;
      }
      (field ?? dropdownListRef.current)?.focus({ preventScroll: true });
    };

    const ownerWindow =
      listboxRef.current?.ownerDocument.defaultView ??
      (typeof window !== 'undefined' ? window : undefined);
    if (!ownerWindow) return;

    focusDropdown();
    const timeoutId = ownerWindow.setTimeout(focusDropdown, 0);
    const frameId = ownerWindow.requestAnimationFrame(focusDropdown);
    const delayedTimeoutId = ownerWindow.setTimeout(focusDropdown, 16);

    return () => {
      ownerWindow.clearTimeout(timeoutId);
      ownerWindow.cancelAnimationFrame(frameId);
      ownerWindow.clearTimeout(delayedTimeoutId);
    };
  }, [config.autoFocus, search]);

  return (
    <div
      ref={setListboxRef}
      className={`dropdown-listbox ${preset?.className ?? ''}`}
      data-part="root"
      data-theme={theme ?? 'default'}
      onScrollCapture={(event) => {
        const target = event.target as HTMLElement;
        if (
          remote &&
          target.scrollHeight - target.scrollTop - target.clientHeight < 48
        )
          remote.loadMore();
      }}
      onKeyUp={(event) => event.stopPropagation()}
      onKeyDown={handlePopupKeyDown}
    >
      {search && (
        <div className="dropdown-search">
          <SearchInput
            inputRef={searchInputRef}
            type="text"
            id={searchId}
            inputClassName={`dropdown-search-input ${theme ? `theme-${theme}` : ''}`}
            placeholder={searchPlaceholder}
            value={searchValue}
            onInput={handleSearchChange}
            aria-label={config.searchAriaLabel ?? 'Search options'}
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
          />
        </div>
      )}
      <DropdownRemoteStatus remote={remoteControls} />
      <DropdownContent
        options={options}
        filteredOptions={filteredOptions}
        multiSelect={multiSelect}
        focusedIndex={focusedIndex}
        selectedOptions={selectedOptions}
        onKeyDown={handleKeyDown}
        onSelect={handleSelect}
        onFocusChange={setFocusedIndex}
        renderOption={renderOption}
        renderNoResults={
          remote
            ? () => (remote.loading || remote.error ? null : remote.text.empty)
            : renderNoResults
        }
        dropdownListRef={dropdownListRef}
        theme={theme}
        optionIdPrefix={listboxId}
        listboxLabel={config.ariaLabel ?? config.searchAriaLabel ?? 'Options'}
        virtualScroll={config.virtualScroll}
        loading={remote?.loading}
      />
      <DropdownRemoteMore remote={remoteControls} />
    </div>
  );
}
export function DropdownContent<T = any>({
  options,
  filteredOptions,
  multiSelect,
  focusedIndex,
  selectedOptions,
  onKeyDown,
  onSelect,
  onFocusChange,
  renderOption,
  renderNoResults,
  dropdownListRef,
  theme,
  optionIdPrefix,
  listboxLabel,
  loading,
  createOption,
  virtualScroll,
}: DropdownContentProps<T>) {
  // Check if an option is selected
  const isOptionSelected = useCallback(
    (option: DropdownOption<T>) => {
      return selectedOptions.some(
        (selected) =>
          JSON.stringify(selected.value) === JSON.stringify(option.value),
      );
    },
    [selectedOptions],
  );

  const renderContent = (option: DropdownOption<T>, isSelected: boolean) =>
    renderOption ? (
      renderOption(h, option, isSelected)
    ) : (
      <div className="option-content">
        {multiSelect && option !== createOption && (
          <input
            type="checkbox"
            checked={isSelected}
            readOnly
            disabled={option.disabled}
            // Only shows the state; the option itself is the control.
            inert
            tabIndex={-1}
            aria-hidden="true"
          />
        )}
        <span>{option.label}</span>
      </div>
    );

  return (
    <>
      <OptionList
        id={optionIdPrefix}
        label={listboxLabel}
        className="dropdown-options"
        virtualScroll={virtualScroll}
        listRef={dropdownListRef}
        rows={filteredOptions.map((option, index) => ({
          key: `${option.label}-${index}`,
          data: option,
          disabled: option.disabled,
          selected: isOptionSelected(option),
        }))}
        activeIndex={focusedIndex}
        multiple={multiSelect}
        busy={loading}
        stateClasses
        onSelect={(row) => onSelect(row.data)}
        onActiveChange={onFocusChange}
        renderRow={({ data: option }, { selected }) => ({
          className: theme
            ? `dropdown-option theme-${theme}`
            : 'dropdown-option',
          attributes: {
            'data-create-option': option === createOption ? 'true' : undefined,
            'data-value':
              typeof option.value === 'string' ||
              typeof option.value === 'number'
                ? String(option.value)
                : undefined,
          },
          content: (
            <>
              {option === createOption && (
                <span aria-hidden="true" class="dropdown-create-marker">
                  +
                </span>
              )}
              {renderContent(option, selected)}
            </>
          ),
        })}
      />
      {!filteredOptions.length && (
        <div className="no-results" role="status">
          {renderNoResults ? renderNoResults(h) : <span>No results found</span>}
        </div>
      )}
    </>
  );
}
