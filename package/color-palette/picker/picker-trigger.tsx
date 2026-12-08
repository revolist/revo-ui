/** @jsxImportSource preact */
import { h } from 'preact';
import chevronDown from '@fortawesome/fontawesome-free/svgs/solid/chevron-down.svg?raw';
import { useControlTooltip } from '../../core/tooltip';
import { formatColor, hexValue } from './color-format';
import type { ColorHsba } from './color-space';
import { InputRow } from './input-row';
import type { ColorInputRow, ColorPickerTrigger, PickerField } from './types';

export interface PickerTriggerProps {
  readonly kind: ColorPickerTrigger;
  readonly label: string;
  /** Visible text of the button trigger; the value is shown when omitted. */
  readonly text?: string;
  readonly popoverId?: string;
  readonly open: boolean;
  readonly anchorName: string;
  readonly inputRow: ColorInputRow;
  readonly field: PickerField;
}

export function PickerTrigger(props: PickerTriggerProps) {
  if (props.kind === 'input') {
    return <InputTrigger {...props} />;
  }
  return <ButtonTrigger {...props} />;
}

function Swatch({ color }: { color: ColorHsba }) {
  return (
    <span
      class="rv-color-picker__swatch rv-color-checkerboard"
      data-part="value-swatch"
      aria-hidden="true"
    >
      <span style={{ background: formatColor(color, 'css') }} />
    </span>
  );
}

/** Popover target attributes; absent when there is no popover to open. */
function popoverProps(props: PickerTriggerProps) {
  if (!props.popoverId) {
    return {};
  }
  return {
    popovertarget: props.popoverId,
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': props.open,
    'aria-controls': props.popoverId,
  };
}

/** The accessible name starts with the visible text (WCAG 2.5.3). */
function triggerName(props: PickerTriggerProps, value: string) {
  const named = `${props.label}: ${value}`;
  return props.text ? `${props.text} (${named})` : named;
}

/** `button` shows the swatch and text; `swatch` shows the swatch and a tooltip. */
function ButtonTrigger(props: PickerTriggerProps) {
  const { field } = props;
  const value = hexValue(field.color);
  const name = triggerName(props, value);
  const iconOnly = props.kind === 'swatch';
  const tooltip = useControlTooltip(name, iconOnly);
  return (
    <button
      type="button"
      class={`rv-color-picker__trigger rv-color-picker__trigger--${props.kind}`}
      data-part="trigger"
      data-state={props.open ? 'open' : 'closed'}
      aria-label={name}
      aria-describedby={field.describedBy}
      aria-invalid={field.invalid || undefined}
      disabled={field.disabled}
      style={{ anchorName: props.anchorName }}
      {...popoverProps(props)}
      {...(iconOnly ? tooltip.triggerProps : {})}
    >
      <Swatch color={field.color} />
      {iconOnly ? (
        tooltip.tooltip
      ) : (
        <TriggerText
          text={props.text ?? value}
          chevron={Boolean(props.popoverId)}
        />
      )}
    </button>
  );
}

function TriggerText({ text, chevron }: { text: string; chevron: boolean }) {
  return (
    <>
      <span class="rv-color-picker__trigger-text">{text}</span>
      {chevron ? (
        <span
          class="rv-color-picker__chevron"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: chevronDown }}
        />
      ) : null}
    </>
  );
}

/** Swatch button plus text fields; without a popover the swatch is a preview. */
function InputTrigger(props: PickerTriggerProps) {
  const { field } = props;
  return (
    <div
      class="rv-color-picker__control"
      data-part="control"
      data-state={props.open ? 'open' : 'closed'}
      data-invalid={field.invalid || undefined}
      data-disabled={field.disabled || undefined}
      style={{ anchorName: props.anchorName }}
    >
      {props.popoverId ? (
        <button
          type="button"
          class="rv-color-picker__trigger rv-color-picker__trigger--addon"
          data-part="trigger"
          data-state={props.open ? 'open' : 'closed'}
          aria-label={`${props.label}: ${hexValue(field.color)}`}
          disabled={field.disabled}
          {...popoverProps(props)}
        >
          <Swatch color={field.color} />
        </button>
      ) : (
        <span class="rv-color-picker__preview" data-part="swatch-preview">
          <Swatch color={field.color} />
        </span>
      )}
      <InputRow {...field} row={props.inputRow} labelPrefix={props.label} />
    </div>
  );
}
