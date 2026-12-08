import type { ClassPreset } from '../presets/types';
/** @jsxImportSource preact */
import { h } from 'preact';
import { PalettePicker } from './palette-picker';
import type { ColorPickerPanelProps } from './picker/picker-props';
import { PickerRoot } from './picker/picker-root';

export type ColorPickerVariant = 'palette' | 'picker';

export type ColorPickerPreset = ClassPreset & {
  props?: {
    optional?: boolean;
    allowHexInput?: boolean;
    disabled?: boolean;
    variant?: ColorPickerVariant;
  };
};

export type ColorPickerProps = ColorPickerPanelProps & {
  /** Theme preset; its props can set `variant`, `disabled` and palette options. */
  readonly preset?: ColorPickerPreset;
  /** Extra classes on the root element. */
  readonly className?: string;
  /** Accessible name of the picker; shown when `showLabel` is set. */
  readonly label: string;
  /** Controlled color. The palette variant expects `#rrggbb`; the picker reads any color. */
  readonly value?: string;
  /**
   * `palette` (default) is the swatch popover with a custom-color fallback.
   * `picker` is the full picker: area, sliders, swatches and fields.
   */
  readonly variant?: ColorPickerVariant;
  /** Palette variant: name of the "no color" choice. Default "Default". */
  readonly defaultLabel?: string;
  /** Palette variant: label of the custom color action. Default "Custom color". */
  readonly customLabel?: string;
  /** Palette variant: name of the hex field. */
  readonly customHexLabel?: string;
  /** Message for text that is not a color. */
  readonly invalidColor?: string;
  /** Palette variant: spoken names keyed by palette color value. */
  readonly colorLabels?: Readonly<Record<string, string>>;
  /** Palette variant: offers the "no color" choice. Default true. */
  readonly optional?: boolean;
  /** Palette variant: set false for a selection-only palette and native color chooser. */
  readonly allowHexInput?: boolean;
  /** Disables every control and closes the popover. */
  readonly disabled?: boolean;
  /**
   * Lowercase hex of the chosen color: `#rrggbb`, or `#rrggbbaa` when the
   * picker color is translucent. The palette variant reports `undefined` for
   * its "no color" choice.
   */
  readonly onChange?: (value: string | undefined) => void;
};

const NO_LABELS: Readonly<Record<string, string>> = {};
const ignore = () => {};

/** Fallbacks for the palette variant's formerly required labels. */
function paletteProps(props: ColorPickerProps) {
  return {
    ...props,
    defaultLabel: props.defaultLabel ?? 'Default',
    customLabel: props.customLabel ?? 'Custom color',
    colorLabels: props.colorLabels ?? NO_LABELS,
    onChange: props.onChange ?? ignore,
  };
}

export function ColorPicker(props: ColorPickerProps) {
  const preset = props.preset;
  const variant = props.variant ?? preset?.props?.variant ?? 'palette';
  if (variant === 'palette') {
    return <PalettePicker {...paletteProps(props)} />;
  }
  return (
    <PickerRoot
      {...props}
      className={`${preset?.className ?? ''} ${props.className ?? ''}`}
      disabled={props.disabled ?? preset?.props?.disabled}
    />
  );
}

export { normalizeHexColor } from './color-model';
export { formatColor, parseColor } from './picker/color-format';
export type { ColorStringFormat } from './picker/color-format';
export {
  getContrastRatio,
  getRelativeLuminance,
  meetsContrast,
  WCAG_CONTRAST,
} from './picker/color-contrast';
export {
  COLOR_CHANNEL_RANGES,
  getColorChannel,
  setColorChannel,
} from './picker/color-space';
export type {
  ColorChannel,
  ColorFormat,
  ColorHsba,
} from './picker/color-space';
export { DEFAULT_COLOR_PICKER_LABELS } from './picker/types';
export type {
  ColorInputRow,
  ColorPickerLabels,
  ColorPickerPlacement,
  ColorPickerTrigger,
  ColorSwatch,
  ColorValueChangeDetails,
} from './picker/types';
export type { ColorPickerPanelProps } from './picker/picker-props';
