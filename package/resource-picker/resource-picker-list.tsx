/** @jsxImportSource preact */
import type { RefObject } from 'preact';
import type { ListOption } from '../option-list/navigation';
import {
  OptionList,
  type ListRow,
  type OptionListRow,
} from '../option-list/option-list';
import { ResourcePickerIdentity } from './resource-picker-option';
import type {
  ResourcePickerId,
  ResourcePickerItem,
  ResourcePickerUnassignedOption,
  SharedResourcePickerProps,
} from './resource-picker.types';
import {
  resourcePickerClasses,
  resourcePickerDataAttribute,
  resourcePickerIdKey,
} from './resource-picker.utils';

/** A row of the dropdown: a resource, or the "unassigned" choice. */
export interface ResourcePickerRow<Resource> extends ListOption {
  /** Absent on the "unassigned" row. */
  readonly resource?: Resource;
  readonly selected: boolean;
}

type PickerProps<
  Id extends ResourcePickerId,
  Resource extends ResourcePickerItem<Id>,
> = Pick<
  SharedResourcePickerProps<Id, Resource>,
  | 'classNames'
  | 'readOnly'
  | 'resourceDataAttribute'
  | 'getAvatarColor'
  | 'virtualScroll'
>;

export interface ResourcePickerListProps<
  Id extends ResourcePickerId,
  Resource extends ResourcePickerItem<Id>,
> extends PickerProps<Id, Resource> {
  readonly id: string;
  readonly label: string;
  readonly listRef: RefObject<HTMLUListElement>;
  readonly rows: readonly ResourcePickerRow<Resource>[];
  readonly activeIndex: number;
  readonly multiple: boolean;
  readonly unassigned?: ResourcePickerUnassignedOption;
  readonly onSelect: (row: ResourcePickerRow<Resource>) => void;
  readonly onActiveChange: (index: number) => void;
}

type RowLook = Pick<
  SharedResourcePickerProps<ResourcePickerId, ResourcePickerItem>,
  'readOnly' | 'classNames'
>;

function rowClass(
  { resource }: ResourcePickerRow<unknown>,
  active: boolean,
  { readOnly, classNames }: RowLook,
): string {
  return resourcePickerClasses(
    'rv-resource-picker__option',
    resource ? undefined : 'rv-resource-picker__option--unassigned',
    readOnly ? 'rv-resource-picker__option--readonly' : undefined,
    active ? 'rv-resource-picker__option--focused' : undefined,
    classNames?.option,
  );
}

function rowAttributes({
  resource,
  selected,
}: ResourcePickerRow<ResourcePickerItem>): OptionListRow['attributes'] {
  return {
    'data-selected': selected ? 'true' : 'false',
    style: resource?.color
      ? { '--rv-resource-picker-accent': resource.color }
      : undefined,
  };
}

function toListRow<Resource extends ResourcePickerItem>(
  row: ResourcePickerRow<Resource>,
): ListRow<ResourcePickerRow<Resource>> {
  return {
    key: row.resource
      ? `resource-${resourcePickerIdKey(row.resource.id)}`
      : 'unassigned',
    data: row,
    disabled: row.disabled,
    selected: row.selected,
  };
}

/** The dropdown's shared option list, with checkboxes and avatars as rows. */
export function ResourcePickerList<
  Id extends ResourcePickerId,
  Resource extends ResourcePickerItem<Id>,
>(props: ResourcePickerListProps<Id, Resource>) {
  const { classNames, readOnly, unassigned } = props;

  const identity = (resource: Resource | undefined) =>
    resource ? (
      <ResourcePickerIdentity
        resource={resource}
        classNames={classNames}
        getAvatarColor={props.getAvatarColor}
      />
    ) : (
      <UnassignedIdentity
        label={unassigned?.label}
        className={classNames?.details}
      />
    );

  const dataAttribute = ({ resource }: ResourcePickerRow<Resource>) =>
    resource
      ? resourcePickerDataAttribute(
          props.resourceDataAttribute,
          String(resource.id),
        )
      : resourcePickerDataAttribute(unassigned?.dataAttribute, '');

  return (
    <OptionList
      id={props.id}
      label={props.label}
      className={resourcePickerClasses(
        'rv-resource-picker__list',
        classNames?.list,
      )}
      listRef={props.listRef}
      virtualScroll={props.virtualScroll}
      rows={props.rows.map(toListRow)}
      activeIndex={props.activeIndex}
      multiple={props.multiple}
      stateClasses
      onSelect={(row) => props.onSelect(row.data)}
      onActiveChange={props.onActiveChange}
      renderRow={({ data: row }, { active }) => ({
        className: rowClass(row, active, props),
        attributes: rowAttributes(row),
        content: (
          <>
            {!readOnly && (
              <RowCheckbox row={row} attributes={dataAttribute(row)} />
            )}
            {identity(row.resource)}
          </>
        ),
      })}
    />
  );
}

/** Only shows the state; the option itself is the control. */
function RowCheckbox({
  row,
  attributes,
}: {
  readonly row: ResourcePickerRow<unknown>;
  readonly attributes: ReturnType<typeof resourcePickerDataAttribute>;
}) {
  return (
    <input
      type="checkbox"
      checked={row.selected}
      readOnly
      disabled={row.disabled}
      inert
      tabIndex={-1}
      aria-hidden="true"
      {...attributes}
    />
  );
}

/** The "unassigned" name, aligned with the names beside avatars. */
export function UnassignedIdentity({
  label,
  className,
}: {
  readonly label?: string;
  readonly className?: string;
}) {
  return (
    <>
      <span class="rv-resource-picker__avatar-spacer" aria-hidden="true" />
      <span
        class={resourcePickerClasses('rv-resource-picker__details', className)}
      >
        <strong>{label}</strong>
      </span>
    </>
  );
}
