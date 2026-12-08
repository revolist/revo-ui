/** @jsxImportSource preact */
import { h } from 'preact';
import { useRef } from 'preact/hooks';
import { formatColor } from './color-format';
import { PickerContent } from './picker-content';
import {
  useFormReset,
  usePickerModel,
  type PickerModel,
  type PickerRootProps,
} from './picker-model';
import { PickerTrigger } from './picker-trigger';

export type { PickerRootProps } from './picker-model';

type ViewProps = {
  readonly props: PickerRootProps;
  readonly model: PickerModel;
};

/** The full picker: trigger, popover or inline panel, messages and form value. */
export function PickerRoot(props: PickerRootProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const model = usePickerModel(props);
  useFormReset(rootRef, model.state.reset);
  const { color, invalid } = model.field;
  return (
    <div
      ref={rootRef}
      class={`rv-color-picker ${props.className}`.trim()}
      data-part="root"
      data-variant="picker"
      data-state={model.open.open ? 'open' : 'closed'}
      data-disabled={props.disabled || undefined}
      data-readonly={props.readOnly || undefined}
      data-invalid={invalid || undefined}
      dir={props.dir}
      style={{ '--rv-color-picker-value': formatColor(color, 'css') }}
      onKeyDownCapture={model.popover.onKeyDownCapture}
    >
      <PickerLabel props={props} model={model} />
      {props.inline ? (
        <InlinePanel props={props} model={model} />
      ) : (
        <PopoverPicker props={props} model={model} />
      )}
      <PickerFooter props={props} model={model} />
    </div>
  );
}

function PickerLabel({ props, model }: ViewProps) {
  if (!props.showLabel) {
    return null;
  }
  return (
    <span id={model.ids.label} class="rv-color-picker__label" data-part="label">
      {props.label}
      {props.required ? (
        <span class="rv-color-picker__required" aria-hidden="true">
          {' *'}
        </span>
      ) : null}
    </span>
  );
}

function Panel({ props, model }: ViewProps) {
  return (
    <PickerContent
      field={model.field}
      id={model.ids.root}
      layout={model.layout}
      format={model.state.format}
      rtl={props.dir === 'rtl'}
      onFormatChange={model.state.changeFormat}
      onSwatch={model.chooseSwatch}
    />
  );
}

function InlinePanel({ props, model }: ViewProps) {
  return (
    <div
      class="rv-color-picker__content rv-color-picker__content--inline"
      data-part="content"
      role="group"
      aria-label={props.showLabel ? undefined : props.label}
      aria-labelledby={props.showLabel ? model.ids.label : undefined}
    >
      <Panel props={props} model={model} />
    </div>
  );
}

function PopoverPicker({ props, model }: ViewProps) {
  return (
    <>
      <PickerTrigger
        kind={props.trigger ?? 'button'}
        label={props.label}
        text={props.triggerText}
        popoverId={model.withPopover ? model.ids.popover : undefined}
        open={model.open.open}
        anchorName={model.ids.anchor}
        inputRow={props.triggerInputs ?? 'hex'}
        field={model.field}
      />
      {model.withPopover ? <PickerPopover props={props} model={model} /> : null}
    </>
  );
}

/** A native `popover="auto"` dialog anchored to the trigger. */
function PickerPopover({ props, model }: ViewProps) {
  return (
    <div
      id={model.ids.popover}
      ref={model.popover.ref}
      class="rv-color-picker__content"
      data-part="content"
      data-placement={props.placement ?? 'top-start'}
      role="dialog"
      aria-label={props.label}
      popover="auto"
      style={{ positionAnchor: model.ids.anchor }}
      onToggle={model.popover.onToggle}
    >
      <Panel props={props} model={model} />
    </div>
  );
}

/** Form value, help text and the polite live region for errors. */
function PickerFooter({ props, model }: ViewProps) {
  const { ids, field } = model;
  return (
    <>
      {props.name ? (
        <input
          type="hidden"
          name={props.name}
          value={formatColor(field.color, model.state.format)}
          disabled={props.disabled}
        />
      ) : null}
      {props.description ? (
        <p
          id={ids.description}
          class="rv-color-picker__description"
          data-part="description"
        >
          {props.description}
        </p>
      ) : null}
      <p
        id={ids.error}
        class="rv-color-picker__error"
        data-part="error"
        aria-live="polite"
      >
        {model.message}
      </p>
    </>
  );
}
