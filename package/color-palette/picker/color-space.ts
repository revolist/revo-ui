/**
 * Picker color model. HSBA is canonical because it keeps hue and saturation
 * stable while the area thumb crosses black, white or gray.
 */
export interface ColorHsba {
  /** Degrees, 0–360. */
  readonly hue: number;
  /** Percent, 0–100. */
  readonly saturation: number;
  /** Percent, 0–100. */
  readonly brightness: number;
  /** Opacity, 0–1. */
  readonly alpha: number;
}

export interface ColorRgba {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
  readonly alpha: number;
}

export interface ColorHsla {
  readonly hue: number;
  readonly saturation: number;
  readonly lightness: number;
  readonly alpha: number;
}

/** Formats that own the picker's string value, views and default inputs. */
export type ColorFormat = 'rgba' | 'hsla' | 'hsba';

export type ColorChannel =
  | 'hue'
  | 'saturation'
  | 'brightness'
  | 'lightness'
  | 'red'
  | 'green'
  | 'blue'
  | 'alpha';

export interface ColorChannelRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** Larger keyboard step for Shift+Arrow and Page Up/Down. */
  readonly pageStep: number;
}

const percent: ColorChannelRange = { min: 0, max: 100, step: 1, pageStep: 10 };
const byte: ColorChannelRange = { min: 0, max: 255, step: 1, pageStep: 16 };

export const COLOR_CHANNEL_RANGES: Readonly<
  Record<ColorChannel, ColorChannelRange>
> = {
  hue: { min: 0, max: 360, step: 1, pageStep: 15 },
  saturation: percent,
  brightness: percent,
  lightness: percent,
  red: byte,
  green: byte,
  blue: byte,
  alpha: { min: 0, max: 1, step: 0.01, pageStep: 0.1 },
};

export const BLACK: ColorHsba = {
  hue: 0,
  saturation: 0,
  brightness: 0,
  alpha: 1,
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function hsbaToRgba({
  hue,
  saturation,
  brightness,
  alpha,
}: ColorHsba): ColorRgba {
  const s = saturation / 100;
  const v = brightness / 100;
  const channel = (n: number) => {
    const k = (n + hue / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return { red: channel(5), green: channel(3), blue: channel(1), alpha };
}

/** `fallbackHue` keeps the previous hue for grays, where RGB has none. */
export function rgbaToHsba(color: ColorRgba, fallbackHue = 0): ColorHsba {
  const r = color.red / 255;
  const g = color.green / 255;
  const b = color.blue / 255;
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  return {
    hue: delta === 0 ? fallbackHue : rgbHue(r, g, b, max, delta),
    saturation: max === 0 ? 0 : (delta / max) * 100,
    brightness: max * 100,
    alpha: color.alpha,
  };
}

function rgbHue(r: number, g: number, b: number, max: number, delta: number) {
  let hue: number;
  if (max === r) {
    hue = ((g - b) / delta) % 6;
  } else if (max === g) {
    hue = (b - r) / delta + 2;
  } else {
    hue = (r - g) / delta + 4;
  }
  return (hue * 60 + 360) % 360;
}

export function hsbaToHsla(color: ColorHsba): ColorHsla {
  const s = color.saturation / 100;
  const v = color.brightness / 100;
  const lightness = v * (1 - s / 2);
  const saturation =
    lightness === 0 || lightness === 1
      ? 0
      : (v - lightness) / Math.min(lightness, 1 - lightness);
  return {
    hue: color.hue,
    saturation: saturation * 100,
    lightness: lightness * 100,
    alpha: color.alpha,
  };
}

/** `fallbackSaturation` keeps HSB saturation when lightness hits black or white. */
export function hslaToHsba(
  color: ColorHsla,
  fallbackSaturation = 0,
): ColorHsba {
  const s = color.saturation / 100;
  const l = color.lightness / 100;
  const brightness = l + s * Math.min(l, 1 - l);
  const saturation =
    brightness === 0 ? fallbackSaturation / 100 : 2 * (1 - l / brightness);
  return {
    hue: color.hue,
    saturation: saturation * 100,
    brightness: brightness * 100,
    alpha: color.alpha,
  };
}

export function isRgbChannel(
  channel: ColorChannel,
): channel is 'red' | 'green' | 'blue' {
  return channel === 'red' || channel === 'green' || channel === 'blue';
}

/** `saturation` is the HSL channel in `hsla` and the HSB channel otherwise. */
function isHslChannel(
  channel: ColorChannel,
  format: ColorFormat,
): channel is 'saturation' | 'lightness' {
  return (
    channel === 'lightness' || (channel === 'saturation' && format === 'hsla')
  );
}

/**
 * Reads one channel. `saturation` means HSL saturation in `hsla` and HSB
 * saturation otherwise, matching the format whose view shows the slider.
 */
export function getColorChannel(
  color: ColorHsba,
  channel: ColorChannel,
  format: ColorFormat = 'hsba',
): number {
  if (isRgbChannel(channel)) {
    return hsbaToRgba(color)[channel];
  }
  if (isHslChannel(channel, format)) {
    return hsbaToHsla(color)[channel];
  }
  return color[channel];
}

export function setColorChannel(
  color: ColorHsba,
  channel: ColorChannel,
  value: number,
  format: ColorFormat = 'hsba',
): ColorHsba {
  const range = COLOR_CHANNEL_RANGES[channel];
  const next = clamp(value, range.min, range.max);
  if (isRgbChannel(channel)) {
    const rgba = { ...hsbaToRgba(color), [channel]: next };
    return rgbaToHsba(rgba, color.hue);
  }
  if (isHslChannel(channel, format)) {
    const hsla = { ...hsbaToHsla(color), [channel]: next };
    return hslaToHsba(hsla, color.saturation);
  }
  return { ...color, [channel]: next };
}

/** Where the color sits on a channel's range: 0 at the minimum, 1 at the maximum. */
export function getChannelPosition(
  color: ColorHsba,
  channel: ColorChannel,
  format: ColorFormat = 'hsba',
): number {
  const range = COLOR_CHANNEL_RANGES[channel];
  const value = getColorChannel(color, channel, format);
  return (value - range.min) / (range.max - range.min);
}

/** Moves a channel to `position` on its range, the inverse of `getChannelPosition`. */
export function setChannelPosition(
  color: ColorHsba,
  channel: ColorChannel,
  position: number,
  format: ColorFormat = 'hsba',
): ColorHsba {
  const range = COLOR_CHANNEL_RANGES[channel];
  const value = range.min + position * (range.max - range.min);
  return setColorChannel(color, channel, value, format);
}

/** Units one key press moves a channel: one step, or a page step when `large`. */
export function keySteps(channel: ColorChannel, large: boolean) {
  const range = COLOR_CHANNEL_RANGES[channel];
  return large ? range.pageStep / range.step : 1;
}

/** Steps a channel by whole keyboard units, clamped to the channel range. */
export function stepColorChannel(
  color: ColorHsba,
  channel: ColorChannel,
  steps: number,
  format: ColorFormat = 'hsba',
): ColorHsba {
  const range = COLOR_CHANNEL_RANGES[channel];
  const current = getColorChannel(color, channel, format);
  const next = roundToStep(current + steps * range.step, range.step);
  return setColorChannel(color, channel, next, format);
}

export function roundToStep(value: number, step: number) {
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  return Number((Math.round(value / step) * step).toFixed(decimals));
}

export function isSameColor(a: ColorHsba, b: ColorHsba) {
  const left = hsbaToRgba(a);
  const right = hsbaToRgba(b);
  return (
    Math.round(left.red) === Math.round(right.red) &&
    Math.round(left.green) === Math.round(right.green) &&
    Math.round(left.blue) === Math.round(right.blue) &&
    Math.abs(left.alpha - right.alpha) < 0.005
  );
}
