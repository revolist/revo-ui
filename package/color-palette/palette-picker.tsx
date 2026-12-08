/** @jsxImportSource preact */
import { h } from 'preact';
import { useState } from 'preact/hooks';
import ban from '@fortawesome/fontawesome-free/svgs/solid/ban.svg?raw';
import chevronDown from '@fortawesome/fontawesome-free/svgs/solid/chevron-down.svg?raw';
import palette from '@fortawesome/fontawesome-free/svgs/solid/palette.svg?raw';
import { useControlTooltip } from '../core/tooltip';
import { ButtonControl, Input } from '../native-control';
import { ColorPalette } from './color-palette';
import { normalizeHexColor } from './color-model';
import {
  COLOR_PICKER_DEFAULT_COLOR,
  COLOR_PICKER_HEX_LENGTH,
} from './color-picker.constants';
import type { ColorPaletteValue } from './palette';
import {
  resolveOptions,
  useHexDraft,
  usePaletteIds,
  usePalettePopover,
  type HexDraft,
  type PaletteIds,
  type PaletteOptionProps,
} from './palette-picker-state';

export interface PalettePickerProps extends PaletteOptionProps {
  readonly className?: string;
  readonly label: string;
  readonly value?: string;
  readonly defaultLabel: string;
  readonly customLabel: string;
  readonly customHexLabel?: string;
  readonly invalidColor?: string;
  readonly colorLabels: Readonly<Record<string, string>>;
  readonly onChange: (value: string | undefined) => void;
}

/** The palette popover with an optional native color input and hex field. */
export function PalettePicker(props: PalettePickerProps) {
  const { label, value, defaultLabel } = props;
  const { optional, allowHexInput, disabled } = resolveOptions(props);
  const ids = usePaletteIds();
  const popover = usePalettePopover(disabled);
  const hex = useHexDraft(value, disabled, props.onChange);
  return (
    <div
      class={`rv-format-color-picker ${props.preset?.className ?? ''} ${props.className ?? ''}`}
      data-part="root"
      onKeyDownCapture={popover.onKeyDownCapture}
    >
      <PaletteTrigger
        label={label}
        value={value}
        defaultLabel={defaultLabel}
        ids={ids}
        open={popover.open}
        disabled={disabled}
      />
      <div
        id={ids.popover}
        ref={popover.ref}
        class="rv-format-color-picker__popover"
        role="dialog"
        aria-label={label}
        popover="auto"
        style={`position-anchor: ${ids.anchor}`}
        onToggle={popover.onToggle}
      >
        <PaletteChoices
          {...props}
          optional={optional}
          disabled={disabled}
          onChosen={popover.close}
        />
        <CustomColor
          customLabel={props.customLabel}
          customHexLabel={props.customHexLabel}
          invalidColor={props.invalidColor}
          ids={ids}
          hex={hex}
          allowHexInput={allowHexInput}
          disabled={disabled}
        />
      </div>
    </div>
  );
}

type PaletteChoicesProps = PalettePickerProps & {
  readonly optional: boolean;
  readonly disabled: boolean;
  readonly onChosen: () => void;
};

/** The palette swatches; choosing one reports it and closes the popover. */
function PaletteChoices(props: PaletteChoicesProps) {
  const { value, disabled } = props;
  const choose = (next: ColorPaletteValue) => {
    if (disabled) {
      return;
    }
    props.onChange(next ?? undefined);
    props.onChosen();
  };
  return (
    <ColorPalette
      value={normalizeHexColor(value) ?? value ?? null}
      ariaLabel={props.label}
      defaultLabel={props.defaultLabel}
      colorAriaLabel={(option) =>
        props.colorLabels[option.value] ?? option.label
      }
      includeDefault={props.optional}
      disabled={disabled}
      onChange={choose}
    />
  );
}

function PickerIcon({
  icon,
  className = 'rv-format-icon rv-format-color-picker__icon',
}: {
  icon: string;
  className?: string;
}) {
  return (
    <span
      class={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icon }}
    />
  );
}

interface PaletteTriggerProps {
  readonly label: string;
  readonly value?: string;
  readonly defaultLabel: string;
  readonly ids: PaletteIds;
  readonly open: boolean;
  readonly disabled: boolean;
}

function PaletteTrigger(props: PaletteTriggerProps) {
  const { ids } = props;
  const shown = props.value?.toUpperCase() ?? props.defaultLabel;
  const tooltip = useControlTooltip(props.label, true, {
    className: 'rv-control-tooltip',
    placement: 'above',
  });
  return (
    <ButtonControl
      unstyled
      type="button"
      class="rv-format-color-picker__trigger"
      aria-label={`${props.label}: ${shown}`}
      aria-haspopup="dialog"
      aria-expanded={props.open}
      aria-controls={ids.popover}
      {...tooltip.triggerProps}
      disabled={props.disabled}
      popovertarget={ids.popover}
      style={`anchor-name: ${ids.anchor}`}
    >
      <TriggerSwatch value={props.value} />
      <span class="rv-format-color-picker__trigger-value">{shown}</span>
      <PickerIcon icon={chevronDown} />
      {tooltip.tooltip}
    </ButtonControl>
  );
}

/** A filled swatch, or a "no color" mark when there is no value. */
function TriggerSwatch({ value }: { value?: string }) {
  if (!value) {
    return (
      <span class="rv-format-color-picker__trigger-swatch rv-format-color-picker__trigger-swatch--empty">
        <PickerIcon icon={ban} className="rv-format-color-picker__empty-icon" />
      </span>
    );
  }
  return (
    <span
      class="rv-format-color-picker__trigger-swatch"
      style={{ backgroundColor: value }}
    />
  );
}

interface CustomColorProps {
  readonly ids: PaletteIds;
  readonly hex: HexDraft;
  readonly customLabel: string;
  readonly customHexLabel?: string;
  readonly invalidColor?: string;
  readonly allowHexInput: boolean;
  readonly disabled: boolean;
}

/** The "Custom color" toggle and the native color input it reveals. */
function CustomColor(props: CustomColorProps) {
  const { ids, hex, customLabel, disabled } = props;
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        id={ids.custom}
        class="rv-format-color-picker__custom-controls"
        data-selection-only={!props.allowHexInput || undefined}
        hidden={!open}
      >
        <Input
          type="color"
          disabled={disabled}
          class="rv-format-color-picker__native"
          aria-label={customLabel}
          title={customLabel}
          value={normalizeHexColor(hex.hex) ?? COLOR_PICKER_DEFAULT_COLOR}
          onInput={(event) => hex.commit(event.currentTarget.value)}
        />
        {props.allowHexInput ? <HexField {...props} /> : null}
      </div>
      <ButtonControl
        unstyled
        type="button"
        class="rv-format-color-picker__custom-action"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={ids.custom}
        title={customLabel}
        onClick={() => setOpen((current) => !current)}
      >
        <PickerIcon icon={palette} />
        {customLabel}
      </ButtonControl>
    </>
  );
}

function HexField({ ids, hex, customHexLabel, ...props }: CustomColorProps) {
  return (
    <>
      <Input
        type="text"
        disabled={props.disabled}
        class="rv-control rv-format-color-picker__hex"
        inputMode="text"
        maxLength={COLOR_PICKER_HEX_LENGTH}
        aria-label={customHexLabel}
        aria-invalid={hex.invalid}
        aria-describedby={hex.invalid ? ids.hexError : undefined}
        title={customHexLabel}
        value={hex.hex.toUpperCase()}
        onInput={(event) => hex.edit(event.currentTarget.value)}
        onChange={(event) => hex.commit(event.currentTarget.value)}
      />
      {hex.invalid ? (
        <span
          id={ids.hexError}
          class="rv-format-color-picker__error"
          role="alert"
        >
          {props.invalidColor}
        </span>
      ) : null}
    </>
  );
}
