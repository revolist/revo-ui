import type { ColorChannel, ColorFormat, ColorHsba } from './color-space';
import type {
  ColorInputRow,
  ColorPickerLabels,
  ColorPickerPlacement,
  ColorPickerTrigger,
  ColorSwatch,
  ColorValueChangeDetails,
} from './types';

/** Props read only by `variant="picker"`. */
export interface ColorPickerPanelProps {
  /** Uncontrolled starting color. Any color `parseColor` reads; default black. */
  readonly defaultValue?: string;
  /** Fires on every change, including each drag frame. */
  readonly onValueChange?: (details: ColorValueChangeDetails) => void;
  /** Fires when a drag, key press, swatch, typed value or eyedropper pick ends. */
  readonly onValueChangeEnd?: (details: ColorValueChangeDetails) => void;
  /** Controlled format of `valueAsString`, the format select and HSL areas. */
  readonly format?: ColorFormat;
  /** Uncontrolled starting format. Default `rgba`. */
  readonly defaultFormat?: ColorFormat;
  /** Fires when the format select changes the format. */
  readonly onFormatChange?: (format: ColorFormat) => void;
  /** Controlled popover state. */
  readonly open?: boolean;
  /** Opens the popover on mount. */
  readonly defaultOpen?: boolean;
  /** Fires when the trigger, Escape, an outside press or a swatch opens or closes the popover. */
  readonly onOpenChange?: (open: boolean) => void;
  /** Renders the panel in place, without a trigger or popover. */
  readonly inline?: boolean;
  /** Keeps every control focusable and readable but stops edits. */
  readonly readOnly?: boolean;
  /** Marks the picker's fields `aria-required` and adds an asterisk to the visible label. */
  readonly required?: boolean;
  /** Marks the picker invalid and shows `errorMessage`. */
  readonly invalid?: boolean;
  /** Adds a hidden form input holding the value in the current format. */
  readonly name?: string;
  /** Base for the IDs of the picker's parts. */
  readonly id?: string;
  /** `rtl` mirrors the area's horizontal axis and arrow keys. */
  readonly dir?: 'ltr' | 'rtl';
  /** Closes the popover after a swatch is chosen. */
  readonly closeOnSelect?: boolean;
  /** Moves focus into the popover when it opens. Default true. */
  readonly openAutoFocus?: boolean;
  /** Preferred side; the popover flips when it does not fit. Default top-start. */
  readonly placement?: ColorPickerPlacement;
  /** `button` (swatch and text), `swatch` (icon only) or `input` (swatch and fields). */
  readonly trigger?: ColorPickerTrigger;
  /** Visible text of the button trigger, such as "Pick a color". */
  readonly triggerText?: string;
  /** Fields shown in the `input` trigger. Default `hex`. */
  readonly triggerInputs?: ColorInputRow;
  /** Shows the 2D area. Default true. */
  readonly area?: boolean;
  /** Horizontal area channel. Default saturation. */
  readonly xChannel?: ColorChannel;
  /** Vertical area channel. Default brightness, or lightness in `hsla`. */
  readonly yChannel?: ColorChannel;
  /** Draws a dot grid over the area. */
  readonly showDots?: boolean;
  /** Channel sliders under the area. Default `['hue', 'alpha']`. */
  readonly sliders?: readonly ColorChannel[];
  /** Default horizontal. Vertical sliders run from the minimum at the bottom. */
  readonly sliderOrientation?: 'horizontal' | 'vertical';
  /** Shows each slider's name and value. */
  readonly sliderLabels?: boolean;
  /** Allows transparency. False removes alpha sliders and fields. Default true. */
  readonly alpha?: boolean;
  /** Shows the eyedropper where the browser supports it. Default true. */
  readonly eyeDropper?: boolean;
  /** Preset colors; give `label` so each one has a spoken name. */
  readonly swatches?: readonly ColorSwatch[];
  /** Rows of text fields in the panel, for example `['rgb', 'hexa']`. */
  readonly inputs?: readonly ColorInputRow[];
  /** Adds an RGB/HSL/HSB select with the matching fields. */
  readonly formatSelect?: boolean;
  /** Shows `label` above the picker instead of only naming its controls. */
  readonly showLabel?: boolean;
  /** Help text linked to every control with `aria-describedby`. */
  readonly description?: string;
  /** Shown and announced while `invalid` is true. */
  readonly errorMessage?: string;
  /** Returns a message when a color is not acceptable, such as low contrast. */
  readonly validate?: (color: ColorHsba) => string | null | undefined | false;
  /** Replaces any announced text, for localization. */
  readonly labels?: Partial<ColorPickerLabels>;
}
