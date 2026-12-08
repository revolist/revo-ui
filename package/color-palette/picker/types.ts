import type { ColorChannel, ColorFormat, ColorHsba } from './color-space';

/** Text the picker announces; override any entry to localize it. */
export interface ColorPickerLabels {
  readonly area: string;
  /** Announced role of the area thumb, for example "2D slider". */
  readonly areaRoleDescription: string;
  readonly eyeDropper: string;
  readonly swatches: string;
  readonly format: string;
  readonly hex: string;
  readonly css: string;
  readonly hue: string;
  readonly saturation: string;
  readonly brightness: string;
  readonly lightness: string;
  readonly red: string;
  readonly green: string;
  readonly blue: string;
  readonly alpha: string;
  readonly invalidColor: string;
  readonly formats: Readonly<Record<ColorFormat, string>>;
}

export const DEFAULT_COLOR_PICKER_LABELS: ColorPickerLabels = {
  area: 'Color area',
  areaRoleDescription: '2D slider',
  eyeDropper: 'Pick a color from the screen',
  swatches: 'Color swatches',
  format: 'Color format',
  hex: 'Hex',
  css: 'CSS color',
  hue: 'Hue',
  saturation: 'Saturation',
  brightness: 'Brightness',
  lightness: 'Lightness',
  red: 'Red',
  green: 'Green',
  blue: 'Blue',
  alpha: 'Alpha',
  invalidColor: 'Enter a valid color',
  formats: { rgba: 'RGB', hsla: 'HSL', hsba: 'HSB' },
};

/** A preset color; a plain string uses the color itself as its name. */
export type ColorSwatch =
  | string
  | {
      readonly value: string;
      readonly label?: string;
      readonly disabled?: boolean;
    };

/** One row of text fields; `hexa` and the `*a` forms add an alpha field. */
export type ColorInputRow =
  | 'hex'
  | 'hexa'
  | 'css'
  | 'rgb'
  | 'rgba'
  | 'hsl'
  | 'hsla'
  | 'hsb'
  | 'hsba';

export type ColorInputChannel = ColorChannel | 'hex' | 'css';

/** Hex and CSS fields hold a whole color; the others hold one number. */
export function isWholeColorField(
  channel: ColorInputChannel,
): channel is 'hex' | 'css' {
  return channel === 'hex' || channel === 'css';
}

export type ColorPickerTrigger = 'button' | 'swatch' | 'input';

export type ColorPickerPlacement =
  | 'bottom-start'
  | 'bottom-end'
  | 'top-start'
  | 'top-end';

export interface ColorValueChangeDetails {
  /** Canonical color; pass it to `formatColor` for any other string form. */
  readonly value: ColorHsba;
  /** The color in the picker's current `format`, e.g. `rgba(235, 94, 65, 1)`. */
  readonly valueAsString: string;
  /** `#RRGGBB`, or `#RRGGBBAA` when the color is translucent. */
  readonly hex: string;
}

/** `change` follows every drag frame; `end` marks a finished adjustment. */
export type ColorChangePhase = 'change' | 'end';

export type ColorChange = (color: ColorHsba, phase: ColorChangePhase) => void;

/** State every control in one picker shares: the color, its flags and callbacks. */
export interface PickerField {
  readonly color: ColorHsba;
  readonly labels: ColorPickerLabels;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly required?: boolean;
  readonly invalid?: boolean;
  readonly describedBy?: string;
  readonly onChange: ColorChange;
  /** Reports whether a field holds text that could not be read as a color. */
  readonly onInputError: (key: string, failed: boolean) => void;
}

export const INPUT_ROW_CHANNELS: Readonly<
  Record<ColorInputRow, readonly ColorInputChannel[]>
> = {
  hex: ['hex'],
  hexa: ['hex', 'alpha'],
  css: ['css'],
  rgb: ['red', 'green', 'blue'],
  rgba: ['red', 'green', 'blue', 'alpha'],
  hsl: ['hue', 'saturation', 'lightness'],
  hsla: ['hue', 'saturation', 'lightness', 'alpha'],
  hsb: ['hue', 'saturation', 'brightness'],
  hsba: ['hue', 'saturation', 'brightness', 'alpha'],
};

/** The color space whose `saturation` an input row edits. */
export function rowFormat(row: ColorInputRow): ColorFormat {
  return row.startsWith('hsl') ? 'hsla' : 'hsba';
}

const OPAQUE_ROWS: Readonly<Record<ColorFormat, ColorInputRow>> = {
  rgba: 'rgb',
  hsla: 'hsl',
  hsba: 'hsb',
};

/** The row the format select shows; it drops the alpha field when alpha is off. */
export function formatInputRow(
  format: ColorFormat,
  alpha: boolean,
): ColorInputRow {
  return alpha ? format : OPAQUE_ROWS[format];
}
