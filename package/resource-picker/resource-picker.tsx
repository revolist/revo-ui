import { useSelectionListTooltips } from '../core/selection-list-tooltips';
import { createControlId } from '../core/control-id';
/** @jsxImportSource preact */
import chevronDownIcon from '@fortawesome/fontawesome-free/svgs/solid/chevron-down.svg?raw';
import xmarkIcon from '@fortawesome/fontawesome-free/svgs/solid/xmark.svg?raw';
import { h } from 'preact';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';

import { focusBesideRemoved } from '../core/focusable';
import {
  closesOptionList,
  isComposing,
  isTextFieldKey,
  optionIndexForKey,
} from '../option-list/navigation';
import { opensOptionList } from '../option-list/opening-keys';
import { createTypeahead } from '../option-list/typeahead';
import { SearchInput } from '../search-input';
import { ResourcePickerAvatar } from './resource-picker-avatar';
import {
  ResourcePickerList,
  UnassignedIdentity,
  type ResourcePickerRow,
} from './resource-picker-list';
import { ResourcePickerOption } from './resource-picker-option';
import { ResourcePickerPopup } from './resource-picker-popup';
import type {
  ResourcePickerId,
  ResourcePickerItem,
  SharedResourcePickerProps,
} from './resource-picker.types';
import {
  resourcePickerClasses,
  resourcePickerDataAttribute,
  resourcePickerIdKey,
  uniqueResourcePickerIds,
} from './resource-picker.utils';
import './resource-picker.scss';

export function SharedResourcePicker<
  Id extends ResourcePickerId,
  Resource extends ResourcePickerItem<Id>,
>({
  preset,
  resources,
  selectedResourceIds,
  text,
  onChange,
  classNames,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  showSearch: showSearchProp,
  presentation: presentationProp,
  multiple: multipleProp,
  preserveOrder: preserveOrderProp,
  unassigned,
  resourceDataAttribute,
  isResourceDisabled,
  getAvatarColor,
  virtualScroll,
}: SharedResourcePickerProps<Id, Resource>) {
  const disabled = disabledProp ?? preset?.props?.disabled ?? false;
  const readOnly = readOnlyProp ?? preset?.props?.readOnly ?? false;
  const showSearch = showSearchProp ?? preset?.props?.showSearch ?? true;
  const presentation =
    presentationProp ?? preset?.props?.presentation ?? 'inline';
  const multiple = multipleProp ?? preset?.props?.multiple ?? true;
  const preserveOrder =
    preserveOrderProp ?? preset?.props?.preserveOrder ?? false;
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [typeahead] = useState(() => createTypeahead());
  const [listboxId] = useState(() => createControlId('rv-resource-list'));
  const popupId = `${listboxId}-popup`;
  const dropdown = presentation === 'dropdown';
  const tooltipRef = useSelectionListTooltips(
    dropdown ? '[role="option"]' : '.rv-resource-picker__option',
  );
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [focusedIndex, setFocusedIndexState] = useState(0);
  // Keys can arrive faster than renders, so they read the latest highlight.
  const focusedIndexRef = useRef(focusedIndex);
  const setFocusedIndex = useCallback((index: number) => {
    focusedIndexRef.current = index;
    setFocusedIndexState(index);
  }, []);
  const closeDropdown = useCallback(() => {
    setOpen(false);
    setSearchText('');
  }, []);
  /** The popup is removed with the focus it holds, so hand that back first. */
  const returnToControl = useCallback(() => {
    controlRef.current?.focus({ preventScroll: true });
    closeDropdown();
  }, [closeDropdown]);
  const selectedKeys = new Set(selectedResourceIds.map(resourcePickerIdKey));
  const orderedResources = useMemo(
    () =>
      preserveOrder
        ? [...resources]
        : [...resources].sort((left, right) =>
            left.name.localeCompare(right.name, undefined, {
              numeric: true,
              sensitivity: 'base',
            }),
          ),
    [preserveOrder, resources],
  );
  const filteredResources = useMemo(() => {
    const query = showSearch ? searchText.trim().toLocaleLowerCase() : '';
    if (!query) {
      return orderedResources;
    }
    return orderedResources.filter((resource) =>
      `${resource.name} ${resource.role ?? ''}`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [showSearch, searchText, orderedResources]);
  const selectedResources = useMemo(() => {
    const resourcesById = new Map(
      resources.map((resource) => [resourcePickerIdKey(resource.id), resource]),
    );
    return selectedResourceIds
      .map((resourceId) => resourcesById.get(resourcePickerIdKey(resourceId)))
      .filter((resource): resource is Resource => !!resource);
  }, [resources, selectedResourceIds]);
  const showUnassigned = !!unassigned && !readOnly;
  const unassignedSelected =
    unassigned?.checked ?? selectedResourceIds.length === 0;
  const rows: ResourcePickerRow<Resource>[] = filteredResources.map(
    (resource) => {
      const selected = selectedKeys.has(resourcePickerIdKey(resource.id));
      return {
        resource,
        selected,
        // A disabled resource can still be removed; read-only rows never dim.
        disabled:
          !readOnly && !selected && isResourceDisabled?.(resource) === true,
      };
    },
  );
  if (showUnassigned) rows.unshift({ selected: unassignedSelected });
  const activeOptionId =
    dropdown && focusedIndex >= 0 && focusedIndex < rows.length
      ? `${listboxId}-option-${focusedIndex}`
      : undefined;

  useEffect(() => {
    if (!dropdown || !open) return;
    const handleOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      const popup = rootRef.current?.ownerDocument.getElementById(popupId);
      if (!rootRef.current?.contains(target) && !popup?.contains(target)) {
        closeDropdown();
      }
    };
    const closeWithAnchor = () => {
      const popup = rootRef.current?.ownerDocument.getElementById(popupId);
      if (popup?.contains(popup.ownerDocument.activeElement)) {
        returnToControl();
      } else {
        closeDropdown();
      }
    };
    const handleAncestorScroll = (event: Event) => {
      const popup = rootRef.current?.ownerDocument.getElementById(popupId);
      const target = event.target;
      if (target instanceof Node && popup?.contains(target)) return;
      closeWithAnchor();
    };
    const handleViewportResize = () => closeWithAnchor();
    document.addEventListener('pointerdown', handleOutsidePointer);
    document.addEventListener('scroll', handleAncestorScroll, true);
    window.addEventListener('resize', handleViewportResize);
    const frame = window.requestAnimationFrame(() =>
      (searchRef.current ?? listRef.current)?.focus({ preventScroll: true }),
    );
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer);
      document.removeEventListener('scroll', handleAncestorScroll, true);
      window.removeEventListener('resize', handleViewportResize);
      window.cancelAnimationFrame(frame);
    };
  }, [closeDropdown, returnToControl, dropdown, open, popupId]);

  useEffect(() => {
    // Start on a resource, never on "unassigned": Enter after a search without
    // matches must not clear the selection. Arrow keys still reach that row.
    setFocusedIndex(rows.findIndex((row) => row.resource && !row.disabled));
  }, [filteredResources, showUnassigned]);

  const updateSelection = (resourceIds: readonly Id[]) => {
    if (readOnly) return;
    onChange(resourceIds);
    if (!multiple && dropdown) {
      closeDropdown();
      controlRef.current?.focus({ preventScroll: true });
    }
  };
  const toggleRow = (row: ResourcePickerRow<Resource> | undefined) => {
    if (!row || row.disabled || disabled || readOnly) return;
    if (!row.resource) {
      if (unassigned?.onChange) unassigned.onChange(!row.selected);
      else onChange([]);
      return;
    }
    const { id } = row.resource;
    if (row.selected) {
      const key = resourcePickerIdKey(id);
      updateSelection(
        selectedResourceIds.filter((item) => resourcePickerIdKey(item) !== key),
      );
    } else {
      updateSelection(
        multiple ? uniqueResourcePickerIds([...selectedResourceIds, id]) : [id],
      );
    }
  };
  const rowLabel = ({ resource }: ResourcePickerRow<Resource>) =>
    resource?.name ?? unassigned?.label ?? '';
  const moveHighlight = (event: KeyboardEvent) => {
    const current = focusedIndexRef.current;
    const next = isTextFieldKey(event)
      ? undefined
      : (optionIndexForKey(event.key, rows, current) ??
        typeahead(event, rows, current, rowLabel));
    if (next === undefined) {
      return false;
    }
    setFocusedIndex(next);
    return true;
  };
  const handleDropdownKeyDown = (event: KeyboardEvent) => {
    if (isComposing(event)) {
      return;
    }
    if (event.key === 'Tab') {
      // The browser continues from the control, not from the detached popup.
      returnToControl();
      return;
    }
    if (closesOptionList(event)) {
      returnToControl();
    } else if (!moveHighlight(event)) {
      const chooses =
        event.key === 'Enter' ||
        (event.key === ' ' && event.target !== searchRef.current);
      if (!chooses) {
        return;
      }
      toggleRow(rows[focusedIndexRef.current]);
    }
    event.preventDefault();
    event.stopPropagation();
  };
  const handleControlKeyDown = (event: KeyboardEvent) => {
    // Chip remove buttons keep their own keys.
    if (disabled || event.target !== event.currentTarget) {
      return;
    }
    if (open) {
      handleDropdownKeyDown(event);
      return;
    }
    const opening = opensOptionList(event, showSearch);
    if (opening) {
      event.preventDefault();
      setOpen(true);
    }
    if (opening === 'move') {
      moveHighlight(event);
    }
  };
  const popupPortalTarget =
    typeof document === 'undefined'
      ? null
      : (rootRef.current?.closest<HTMLElement>('dialog, .rv-dialog-overlay') ??
        document.body);
  const emptyText = resources.length ? text.emptySearch : text.emptyResources;
  const showEmpty =
    !filteredResources.length && (resources.length > 0 || !showUnassigned);
  const emptyMessage = showEmpty ? (
    <ResourcePickerEmpty className={classNames?.muted} text={emptyText} />
  ) : undefined;
  const popover = (
    <div
      ref={tooltipRef}
      class={`rv-resource-picker__popover ${preset?.className ?? ''}`}
      data-part="popup"
      data-preset-surface=""
      onKeyDown={dropdown ? handleDropdownKeyDown : undefined}
    >
      {showSearch && (
        <SearchInput
          inputRef={searchRef}
          rootClassName="rv-resource-picker__search-control"
          inputClassName={resourcePickerClasses(
            'rv-resource-picker__search',
            classNames?.search,
          )}
          value={searchText}
          disabled={disabled}
          placeholder={text.searchPlaceholder}
          aria-label={text.searchAriaLabel}
          aria-controls={dropdown ? listboxId : undefined}
          aria-activedescendant={activeOptionId}
          onValueChange={setSearchText}
        />
      )}
      {dropdown ? (
        // Keep focus in the search field while rows are clicked.
        <div
          class="rv-resource-picker__results"
          onMouseDown={(event) => event.preventDefault()}
        >
          <ResourcePickerList
            id={listboxId}
            label={text.groupAriaLabel}
            listRef={listRef}
            rows={rows}
            activeIndex={focusedIndex}
            multiple={multiple}
            readOnly={readOnly}
            unassigned={unassigned}
            classNames={classNames}
            resourceDataAttribute={resourceDataAttribute}
            getAvatarColor={getAvatarColor}
            virtualScroll={virtualScroll}
            onSelect={toggleRow}
            onActiveChange={setFocusedIndex}
          />
          {emptyMessage}
        </div>
      ) : (
        <div
          class={resourcePickerClasses(
            'rv-resource-picker__list',
            classNames?.list,
          )}
          role="group"
          aria-label={text.groupAriaLabel}
        >
          {showUnassigned ? (
            <label
              class={resourcePickerClasses(
                'rv-resource-picker__option rv-resource-picker__option--unassigned',
                classNames?.option,
              )}
            >
              <input
                type="checkbox"
                checked={unassignedSelected}
                disabled={disabled}
                {...resourcePickerDataAttribute(unassigned.dataAttribute, '')}
                onChange={(event) =>
                  unassigned.onChange
                    ? unassigned.onChange(event.currentTarget.checked)
                    : onChange([])
                }
              />
              <UnassignedIdentity
                label={unassigned.label}
                className={classNames?.details}
              />
            </label>
          ) : null}
          {emptyMessage ??
            filteredResources.map((resource) => (
              <ResourcePickerOption
                key={resourcePickerIdKey(resource.id)}
                resource={resource}
                selected={selectedKeys.has(resourcePickerIdKey(resource.id))}
                selectedResourceIds={selectedResourceIds}
                disabled={disabled}
                readOnly={readOnly}
                multiple={multiple}
                resourceDataAttribute={resourceDataAttribute}
                classNames={classNames}
                isResourceDisabled={isResourceDisabled}
                getAvatarColor={getAvatarColor}
                onChange={updateSelection}
              />
            ))}
        </div>
      )}
    </div>
  );

  return (
    <div
      ref={rootRef}
      data-part="root"
      class={resourcePickerClasses(
        'rv-resource-picker',
        preset?.className,
        dropdown ? 'rv-resource-picker--dropdown' : undefined,
        open ? 'rv-resource-picker--open' : undefined,
        classNames?.root,
      )}
    >
      {dropdown ? (
        <div
          ref={controlRef}
          class="rv-resource-picker__control"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-disabled={disabled || undefined}
          aria-readonly={readOnly || undefined}
          aria-haspopup="listbox"
          aria-label={text.groupAriaLabel}
          tabIndex={disabled ? -1 : 0}
          onClick={(event) => {
            if (disabled) return;
            // Consumers may wrap the picker in a label. Own the click so the
            // label cannot forward it to the first chip remove button.
            event.preventDefault();
            if (open) {
              closeDropdown();
              return;
            }
            setOpen(true);
          }}
          onKeyDown={handleControlKeyDown}
        >
          <div class="rv-resource-picker__chips">
            {selectedResources.length ? (
              selectedResources.map((resource) => (
                <span
                  class="rv-resource-picker__chip"
                  key={resourcePickerIdKey(resource.id)}
                >
                  <ResourcePickerAvatar
                    resource={resource}
                    className={classNames?.avatar}
                    color={getAvatarColor?.(resource)}
                  />
                  <span class="rv-resource-picker__chip-label">
                    {resource.name}
                  </span>
                  {!disabled && !readOnly ? (
                    <button
                      type="button"
                      class="rv-resource-picker__chip-remove"
                      aria-label={`Remove ${resource.name}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        focusBesideRemoved(
                          event.currentTarget,
                          controlRef.current!,
                        );
                        onChange(
                          selectedResourceIds.filter(
                            (id) =>
                              resourcePickerIdKey(id) !==
                              resourcePickerIdKey(resource.id),
                          ),
                        );
                      }}
                    >
                      <span
                        aria-hidden="true"
                        dangerouslySetInnerHTML={{ __html: xmarkIcon }}
                      />
                    </button>
                  ) : null}
                </span>
              ))
            ) : (
              <span class="rv-resource-picker__placeholder">
                {text.searchPlaceholder}
              </span>
            )}
          </div>
          <span
            class="rv-resource-picker__chevron"
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: chevronDownIcon }}
          />
        </div>
      ) : null}
      {!dropdown ? (
        popover
      ) : open && popupPortalTarget ? (
        <ResourcePickerPopup
          triggerRef={controlRef}
          portalTarget={popupPortalTarget}
          popupId={popupId}
        >
          {popover}
        </ResourcePickerPopup>
      ) : null}
    </div>
  );
}

function ResourcePickerEmpty({
  className,
  text,
}: {
  readonly className?: string;
  readonly text: string;
}) {
  return (
    <span
      role="status"
      class={resourcePickerClasses('rv-resource-picker__empty', className)}
    >
      {text}
    </span>
  );
}
