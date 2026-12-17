/** @jsxImportSource preact */
import { h } from 'preact';
import type { DropdownEnvironment } from '../../dropdown/dropdown.types';
import { Select } from '../../select';
import { ColorPalette } from '../color-palette';
import type { ColorPaletteOption, ColorPaletteValue } from '../palette';
import type { AreaAxes } from './area-background';
import { ChannelSlider } from './channel-slider';
import { ColorArea } from './color-area';
import { parseColor } from './color-format';
import {
  isSameColor,
  type ColorChannel,
  type ColorFormat,
  type ColorHsba,
} from './color-space';
import { EyeDropperButton, useEyeDropperSupport } from './eye-dropper';
import { InputRow } from './input-row';
import {
  formatInputRow,
  type ColorInputRow,
  type ColorSwatch,
  type PickerField,
} from './types';

/** What the popover (or inline panel) shows, top to bottom. */
export interface PickerLayout {
  readonly area: boolean;
  readonly xChannel?: ColorChannel;
  readonly yChannel?: ColorChannel;
  readonly showDots: boolean;
  readonly sliders: readonly ColorChannel[];
  readonly sliderOrientation: 'horizontal' | 'vertical';
  readonly sliderLabels: boolean;
  readonly eyeDropper: boolean;
  readonly swatches: readonly ColorSwatch[];
  readonly inputs: readonly ColorInputRow[];
  readonly formatSelect: boolean;
  readonly alpha: boolean;
}

export interface PickerContentProps {
  readonly layout: PickerLayout;
  readonly field: PickerField;
  readonly format: ColorFormat;
  readonly id: string;
  readonly rtl?: boolean;
  readonly onSwatch: (color: ColorHsba) => void;
  readonly onFormatChange: (format: ColorFormat) => void;
}

const FORMATS: readonly ColorFormat[] = ['rgba', 'hsla', 'hsba'];

export function hasPickerContent(layout: PickerLayout) {
  return (
    layout.area ||
    layout.sliders.length > 0 ||
    layout.swatches.length > 0 ||
    layout.inputs.length > 0 ||
    layout.formatSelect
  );
}

export function swatchOptions(
  swatches: readonly ColorSwatch[],
): ColorPaletteOption[] {
  return swatches.map((swatch) =>
    typeof swatch === 'string'
      ? { value: swatch, label: swatch }
      : { ...swatch, label: swatch.label ?? swatch.value },
  );
}

/** Area axes default to saturation × brightness, or × lightness in HSL. */
function areaAxes(layout: PickerLayout, format: ColorFormat): AreaAxes {
  return {
    x: layout.xChannel ?? 'saturation',
    y: layout.yChannel ?? (format === 'hsla' ? 'lightness' : 'brightness'),
    format,
  };
}

/** An opaque picker shows no alpha slider. */
function visibleSliders(layout: PickerLayout) {
  if (layout.alpha) {
    return layout.sliders;
  }
  return layout.sliders.filter((channel) => channel !== 'alpha');
}

/** The format select's row comes first, then the other requested rows. */
function inputRows(layout: PickerLayout, formatRow?: ColorInputRow) {
  if (!formatRow) {
    return layout.inputs;
  }
  return [formatRow, ...layout.inputs.filter((row) => row !== formatRow)];
}

/** The swatch that shows the current color, compared at 8-bit precision. */
function selectedSwatch(
  options: readonly ColorPaletteOption[],
  color: ColorHsba,
) {
  return options.find((option) => {
    const parsed = parseColor(option.value);
    return parsed !== undefined && isSameColor(parsed, color);
  });
}

export function PickerContent(props: PickerContentProps) {
  const { layout, field } = props;
  return (
    <div class="rv-color-picker__panel" data-part="content-body">
      {layout.area ? (
        <ColorArea
          {...field}
          axes={areaAxes(layout, props.format)}
          showDots={layout.showDots}
          rtl={props.rtl}
          thumbId={`${props.id}-area`}
        />
      ) : null}
      <PickerControls {...props} />
      <PickerSwatches {...props} />
      <PickerInputs {...props} />
    </div>
  );
}

/** The eyedropper beside the channel sliders. */
function PickerControls({ layout, field, format, id }: PickerContentProps) {
  const dropper = useEyeDropperSupport() && layout.eyeDropper;
  const sliders = visibleSliders(layout);
  if (!sliders.length && !dropper) {
    return null;
  }
  return (
    <div class="rv-color-picker__controls" data-part="controls">
      {dropper ? (
        <EyeDropperButton {...field} label={field.labels.eyeDropper} />
      ) : null}
      <div
        class="rv-color-picker__sliders"
        data-orientation={layout.sliderOrientation}
      >
        {sliders.map((channel) => (
          <ChannelSlider
            {...field}
            key={channel}
            id={`${id}-${channel}`}
            channel={channel}
            format={format}
            orientation={layout.sliderOrientation}
            showLabel={layout.sliderLabels}
          />
        ))}
      </div>
    </div>
  );
}

function PickerSwatches({ layout, field, onSwatch }: PickerContentProps) {
  const options = swatchOptions(layout.swatches);
  if (!options.length) {
    return null;
  }
  const select = (value: ColorPaletteValue) => {
    const parsed = parseColor(value);
    if (parsed && !field.readOnly) {
      onSwatch(parsed);
    }
  };
  return (
    <ColorPalette
      className="rv-color-picker__swatches"
      value={selectedSwatch(options, field.color)?.value ?? ''}
      options={options}
      ariaLabel={field.labels.swatches}
      defaultLabel=""
      colorAriaLabel={(option) => option.label}
      includeDefault={false}
      disabled={field.disabled}
      onChange={select}
    />
  );
}

function PickerInputs(props: PickerContentProps) {
  const { layout, field } = props;
  const formatRow = layout.formatSelect
    ? formatInputRow(props.format, layout.alpha)
    : undefined;
  const rows = inputRows(layout, formatRow);
  if (!rows.length) {
    return null;
  }
  return (
    <div class="rv-color-picker__inputs" data-part="inputs">
      {layout.formatSelect ? <FormatSelect {...props} /> : null}
      {rows.map((row) => (
        <InputRow
          {...field}
          key={row}
          id={props.id}
          row={row}
          showLabel={row !== formatRow}
        />
      ))}
    </div>
  );
}

/** Like a native select, keep focus on the field when its list is dismissed. */
const RETURN_FOCUS: DropdownEnvironment = {
  onOpen: (trigger) => () => {
    const { activeElement, body } = trigger.ownerDocument;
    if (!activeElement || activeElement === body) {
      trigger.focus({ preventScroll: true });
    }
  },
};

function FormatSelect({ field, format, onFormatChange }: PickerContentProps) {
  const { labels } = field;
  return (
    <div data-part="format-select">
      <Select
        className="rv-color-picker__format"
        aria-label={labels.format}
        value={format}
        disabled={field.disabled}
        environment={RETURN_FOCUS}
        onValueChange={(value) => onFormatChange(value as ColorFormat)}
      >
        {FORMATS.map((option) => (
          <option key={option} value={option}>
            {labels.formats[option]}
          </option>
        ))}
      </Select>
    </div>
  );
}
