/** @jsxImportSource preact */
import { acceptsEscape, isTopDismissalLayer } from '../core/dismissal-layer';
import { h } from 'preact';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
import { ownsPopupTarget } from '../core/popup-ownership';
import { useTriggerTooltip } from './trigger-tooltip';
import { useSelectionListTooltips } from '../core/selection-list-tooltips';
import { chevronDownIcon } from '../icons';
import { closesOptionList, isComposing } from '../option-list/navigation';
import { DropdownPopup } from './popup';
import { nextPopupControl } from './popup-controls';
import {
  DropdownContent,
  DropdownRemoteMore,
  DropdownRemoteStatus,
  revealDropdownOption,
} from './content';
import { getSelectedOptions, useDropdownService } from './dropdown.service';
import { useRemoteDropdown } from './remote-hook';
import { MultiselectCount, MultiselectValue } from './values';
import type { DropdownOption, DropdownProps } from './dropdown.types';

/** Editable field adapter; the shared service owns filtering, selection and tags. */
export function AutocompleteDropdown<T>(props: DropdownProps<T>) {
  const {
    source,
    preset,
    config: configProp,
    value,
    disabled: disabledProp,
    onChange,
    onCreateOption,
    environment,
  } = props;
  const config = { ...preset?.props?.config, ...configProp };
  const disabled = disabledProp ?? preset?.props?.disabled ?? false;
  const currentProps = useRef(props);
  currentProps.current = props;
  const multiSelect = !!config.multiSelect;
  const { title, ...triggerAttributes } = props.triggerAttributes ?? {};
  const [open, setOpen] = useState(!!config.autoOpen && !disabled);
  const trigger = useTriggerTooltip<HTMLDivElement>({
    hint: typeof title === 'string' ? title : undefined,
    overflow: config.overflowTooltip,
    open,
  });
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const revealActive = useRef(true);
  const tooltips = useSelectionListTooltips();
  const [generatedId] = useState(
    () => `dropdown-${Math.random().toString(36).slice(2, 9)}`,
  );
  const id = props.id ?? generatedId;
  const listboxId = `${id}-listbox`;
  const menuId = `${id}-menu`;
  const openRef = useRef(open);
  const previousAutoOpen = useRef(config.autoOpen);
  const initialQuery = useRef(config.initialSearch ?? '');
  const [created, setCreated] = useState<DropdownOption<T>[]>([]);
  useLayoutEffect(() => setCreated([]), [props.dataContext, props.dataSource]);
  // Once the host owns a created option, its source also owns later removal.
  useLayoutEffect(() => {
    setCreated((current) => {
      const pending = current.filter(
        (option) =>
          !source.some(
            (item) =>
              JSON.stringify(item.value) === JSON.stringify(option.value),
          ),
      );
      return pending.length === current.length ? current : pending;
    });
  }, [source]);
  const knownSource = useMemo(
    () => [
      ...source,
      ...created.filter(
        (option) =>
          !source.some(
            (item) =>
              JSON.stringify(item.value) === JSON.stringify(option.value),
          ),
      ),
    ],
    [source, created],
  );
  const remote = useRemoteDropdown({
    ...props,
    source: knownSource,
    open,
    initialQuery: initialQuery.current,
  });
  const remoteSelection = useMemo(
    () =>
      getSelectedOptions(
        [
          ...remote.selected,
          ...knownSource.filter(
            (option) =>
              !remote.selected.some(
                (item) =>
                  JSON.stringify(item.value) === JSON.stringify(option.value),
              ),
          ),
        ],
        value,
        multiSelect,
      ),
    [remote.selected, knownSource, value, multiSelect],
  );
  const options = props.dataSource ? remote.items : knownSource;
  const close = (focusNext = false) => {
    if (!openRef.current) return;
    openRef.current = false;
    setOpen(false);
    currentProps.current.onClose?.(focusNext);
  };
  const service = useDropdownService(
    options,
    value,
    (next) => {
      if (!disabled) onChange?.(next);
    },
    { ...config, search: true, autocomplete: true },
    close,
    props.dataSource ? { ...remote, selected: remoteSelection } : undefined,
    (option) => {
      setCreated((current) => [...current, option]);
      onCreateOption?.(option);
    },
    open,
  );
  const activeId =
    open &&
    !disabled &&
    service.focusedIndex >= 0 &&
    service.focusedIndex < service.filteredOptions.length &&
    !service.filteredOptions[service.focusedIndex]?.disabled
      ? `${listboxId}-option-${service.focusedIndex}`
      : undefined;
  const selectedLabel = service.selectedOptions[0]?.label ?? '';
  const openInput = (query = multiSelect ? '' : selectedLabel) => {
    if (disabled || openRef.current) return;
    revealActive.current = true;
    initialQuery.current = query;
    service.setSearchQuery(query);
    openRef.current = true;
    setOpen(true);
  };
  useEffect(() => {
    if (disabled) close();
    else if (config.autoOpen && !previousAutoOpen.current)
      openInput(config.initialSearch ?? '');
    previousAutoOpen.current = config.autoOpen;
  }, [disabled, config.autoOpen]);
  useLayoutEffect(() => {
    if (open && !disabled) input.current?.focus({ preventScroll: true });
  }, [open, disabled]);
  useLayoutEffect(() => {
    if (!revealActive.current || !open || !activeId) return;
    revealActive.current = false;
    revealDropdownOption(list.current, activeId);
  });
  useEffect(() => {
    if (open && trigger.current)
      return environment?.onOpen?.(trigger.current, close);
  }, [open]);
  useEffect(() => {
    if (!open || config.closeOnClickOutside === false) return;
    const document = trigger.current!.ownerDocument;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const popup = document.getElementById(menuId);
      if (
        !popup ||
        !isTopDismissalLayer(popup) ||
        trigger.current?.contains(target) ||
        ownsPopupTarget(popup, target)
      )
        return;
      if (props.beforeOutsideClose?.() === false) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      close();
    };
    const capture = !!props.beforeOutsideClose;
    document.addEventListener('pointerdown', outside, capture);
    return () => document.removeEventListener('pointerdown', outside, capture);
  }, [open, config.closeOnClickOutside, props.beforeOutsideClose]);
  const focusInput = () => input.current?.focus({ preventScroll: true });
  const popupRoot = useRef<HTMLDivElement | null>(null);
  const popupRef = useCallback(
    (element: HTMLDivElement | null) => {
      popupRoot.current = element;
      tooltips(element);
    },
    [tooltips],
  );

  const handleTab = (event: KeyboardEvent) => {
    const popup = popupRoot.current;
    const target = event.target as Element;
    const inPopup = !!popup?.contains(target);
    // "Retry" and "Load more" are reachable before Tab leaves the field.
    const control =
      popup && (inPopup || !event.shiftKey)
        ? nextPopupControl(popup, inPopup ? target : popup, event.shiftKey)
        : undefined;
    if (control || (inPopup && event.shiftKey)) {
      event.preventDefault();
      (control ?? input.current)?.focus();
      return;
    }
    focusInput();
    close(true);
  };

  const handleInputKeyDown = (event: KeyboardEvent) => {
    if (disabled) {
      return;
    }
    event.stopPropagation();
    if (isComposing(event)) {
      return;
    }
    const arrow = ['ArrowDown', 'ArrowUp'].includes(event.key);
    if (event.key === 'Tab') {
      handleTab(event);
    } else if (acceptsEscape(event) || (open && closesOptionList(event))) {
      if (open) {
        event.preventDefault();
      }
      close();
    } else if (!open && arrow) {
      event.preventDefault();
      openInput();
    } else if (open && event.key !== ' ') {
      service.handleKeyDown(event);
    }
  };

  /** Retry and Load more disappear once used, so focus returns to the field. */
  const remoteControls = props.dataSource && {
    ...remote,
    retry: () => {
      focusInput();
      remote.retry();
    },
    loadMore: () => {
      focusInput();
      remote.loadMore();
    },
  };
  const portalTarget =
    config.portalTarget ??
    (config.topLayer
      ? trigger.current?.closest<HTMLElement>(
          'dialog[open], [role=dialog], revo-grid',
        )
      : undefined) ??
    input.current?.ownerDocument.body ??
    (typeof document !== 'undefined' ? document.body : undefined);

  return (
    <div
      className={`dropdown-container ${preset?.className ?? ''} ${props.className ?? ''} ${disabled ? 'disabled' : ''}`}
      data-part="root"
      data-preset-surface={props.presetSurface ? '' : undefined}
      style={props.style}
    >
      <div
        {...triggerAttributes}
        ref={trigger}
        className={`dropdown-trigger dropdown-trigger--editable ${open ? 'open' : ''}`}
        data-part="trigger"
        onClick={() => {
          openInput();
          input.current?.focus({ preventScroll: true });
        }}
      >
        {multiSelect &&
          service.selectedOptions.length > 0 &&
          (config.selectedDisplay === 'count' ? (
            <MultiselectCount
              label={props.placeholder}
              count={service.selectedOptions.length}
            />
          ) : (
            <MultiselectValue
              options={service.selectedOptions}
              renderValue={props.renderValue}
              removeOption={(option) => {
                service.handleSelect(option);
                input.current?.focus({ preventScroll: true });
              }}
              disabled={disabled}
              removeLabel={config.removeLabel}
            />
          ))}
        <input
          ref={input}
          id={id}
          className="dropdown-autocomplete-input"
          type="text"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={open && !disabled}
          aria-controls={open && !disabled ? listboxId : undefined}
          aria-activedescendant={activeId}
          aria-label={config.ariaLabel ?? config.searchAriaLabel}
          aria-labelledby={config.ariaLabelledBy}
          aria-describedby={config.ariaDescribedBy}
          disabled={disabled}
          placeholder={props.placeholder ?? config.searchPlaceholder}
          value={open ? service.searchValue : multiSelect ? '' : selectedLabel}
          onInput={(event) => {
            if (disabled) return;
            if (!openRef.current) openInput(event.currentTarget.value);
            else service.handleSearchChange(event);
          }}
          onKeyDown={handleInputKeyDown}
          onBlur={(event) => {
            if (config.closeOnClickOutside === false) return;
            const popup =
              event.currentTarget.ownerDocument.getElementById(menuId);
            if (!ownsPopupTarget(popup, event.relatedTarget as Node | null))
              close();
          }}
        />
        <span
          className="dropdown-arrow"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: chevronDownIcon }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.stopPropagation();
            if (open) close();
            else openInput();
            input.current?.focus({ preventScroll: true });
          }}
        />
      </div>
      {open && !disabled && (
        <DropdownPopup
          triggerRef={trigger}
          portalTarget={portalTarget}
          topLayer={config.topLayer}
          dropdownMenuId={menuId}
          popupClassName={[preset?.className, config.popupClassName]
            .filter(Boolean)
            .join(' ')}
          inheritedPresetSurface={!!preset?.className}
          theme={config.theme}
          maxHeight={config.maxHeight}
          matchTriggerWidth
          onPointerRelease={environment?.onPointerRelease}
        >
          <div
            className="dropdown-listbox"
            ref={popupRef}
            onMouseDown={(event) => {
              if ((event.target as Element).closest('[role="option"]'))
                event.preventDefault();
            }}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Tab') {
                handleTab(event);
              } else if (acceptsEscape(event)) {
                event.preventDefault();
                focusInput();
                close();
              }
            }}
            onScrollCapture={(event) => {
              const target = event.target as HTMLElement;
              if (
                props.dataSource &&
                target.scrollHeight - target.scrollTop - target.clientHeight <
                  48
              )
                remote.loadMore();
            }}
          >
            <DropdownRemoteStatus remote={remoteControls} />
            <DropdownContent
              options={options}
              filteredOptions={service.filteredOptions}
              multiSelect={multiSelect}
              focusedIndex={service.focusedIndex}
              selectedOptions={service.selectedOptions}
              onKeyDown={service.handleKeyDown}
              onSelect={service.handleSelect}
              onFocusChange={service.setFocusedIndex}
              renderOption={props.renderOption}
              renderNoResults={
                props.dataSource
                  ? () =>
                      remote.loading || remote.error ? null : remote.text.empty
                  : props.renderNoResults
              }
              dropdownListRef={list}
              theme={config.theme}
              optionIdPrefix={listboxId}
              listboxLabel={
                config.ariaLabel ?? config.searchAriaLabel ?? 'Options'
              }
              loading={props.dataSource ? remote.loading : undefined}
              createOption={service.createOption}
              virtualScroll={config.virtualScroll}
            />
            <DropdownRemoteMore remote={remoteControls} />
          </div>
        </DropdownPopup>
      )}
      {props.name && (
        <input
          type="hidden"
          name={props.name}
          value={JSON.stringify(
            multiSelect
              ? service.selectedOptions.map((option) => option.value)
              : (service.selectedOptions[0]?.value ?? ''),
          )}
        />
      )}
    </div>
  );
}
