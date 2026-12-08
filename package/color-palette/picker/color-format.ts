import {
  clamp,
  hsbaToHsla,
  hsbaToRgba,
  hslaToHsba,
  rgbaToHsba,
  type ColorHsba,
  type ColorRgba,
} from './color-space';

/** String forms accepted by `formatColor`; `css` is hex when opaque. */
export type ColorStringFormat =
  | 'hex'
  | 'hexa'
  | 'rgb'
  | 'rgba'
  | 'hsl'
  | 'hsla'
  | 'hsb'
  | 'hsba'
  | 'css';

export function formatColor(
  color: ColorHsba,
  format: ColorStringFormat,
): string {
  switch (format) {
    case 'hex':
    case 'hexa':
      return formatHex(hsbaToRgba(color), format === 'hexa');
    case 'rgb':
    case 'rgba':
      return formatRgb(hsbaToRgba(color), format === 'rgba');
    case 'hsl':
    case 'hsla':
      return formatHsl(color, format === 'hsla');
    case 'hsb':
    case 'hsba':
      return formatHsb(color, format === 'hsba');
    case 'css':
      return formatColor(color, color.alpha < 1 ? 'rgba' : 'hex');
  }
}

/** `#RRGGBB`, or `#RRGGBBAA` when the color is translucent. */
export function hexValue(color: ColorHsba) {
  return formatColor(color, color.alpha < 1 ? 'hexa' : 'hex');
}

/** Two decimals at most, without trailing zeros: `58.82`, `100`, `0.5`. */
function decimal(value: number) {
  return String(Math.round(value * 100) / 100);
}

function hexByte(value: number) {
  return Math.round(clamp(value, 0, 255))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

function formatHex(rgba: ColorRgba, withAlpha: boolean) {
  const alpha = withAlpha ? hexByte(rgba.alpha * 255) : '';
  return `#${hexByte(rgba.red)}${hexByte(rgba.green)}${hexByte(rgba.blue)}${alpha}`;
}

function formatRgb(rgba: ColorRgba, withAlpha: boolean) {
  const body = [rgba.red, rgba.green, rgba.blue]
    .map((value) => Math.round(value))
    .join(', ');
  return withAlpha ? `rgba(${body}, ${decimal(rgba.alpha)})` : `rgb(${body})`;
}

function formatHsl(color: ColorHsba, withAlpha: boolean) {
  const { hue, saturation, lightness } = hsbaToHsla(color);
  const body = `${decimal(hue)}, ${decimal(saturation)}%, ${decimal(lightness)}%`;
  return withAlpha ? `hsla(${body}, ${decimal(color.alpha)})` : `hsl(${body})`;
}

function formatHsb(color: ColorHsba, withAlpha: boolean) {
  const { hue, saturation, brightness } = color;
  const body = `${decimal(hue)}, ${decimal(saturation)}%, ${decimal(brightness)}%`;
  return withAlpha ? `hsba(${body}, ${decimal(color.alpha)})` : `hsb(${body})`;
}

const HEX = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const FUNCTION = /^(rgba?|hsla?|hsba?|hsva?)\(\s*([^()]*)\)$/i;
const NUMBER = /^([+-]?(?:\d+\.?\d*|\.\d+))(%|deg)?$/i;

/** What 100% means for each argument: three channels, then alpha. */
const RGB_SCALES = [255, 255, 255, 1];
const HUE_SCALES = [360, 100, 100, 1];

const CSS_WIDE_KEYWORDS = new Set([
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
  'currentcolor',
]);

/**
 * Parses hex (3, 4, 6 or 8 digits, `#` optional), comma- or space-separated
 * `rgb[a]()`, `hsl[a]()` and `hsb[a]()`/`hsv[a]()`. In a browser it also
 * resolves any other CSS color, such as `rebeccapurple` or `oklch()`, to sRGB.
 * Returns `undefined` for anything else; it never throws.
 */
export function parseColor(
  text: string | null | undefined,
): ColorHsba | undefined {
  const source = text?.trim();
  if (!source) {
    return undefined;
  }
  const hex = HEX.exec(source);
  if (hex) {
    return rgbaToHsba(parseHex(hex[1]));
  }
  const call = FUNCTION.exec(source);
  if (call) {
    return parseFunction(call[1].toLowerCase(), call[2]);
  }
  return resolveCssColor(source);
}

function parseHex(digits: string): ColorRgba {
  const full =
    digits.length <= 4
      ? [...digits].map((digit) => digit + digit).join('')
      : digits;
  const byte = (index: number) =>
    Number.parseInt(full.slice(index * 2, index * 2 + 2), 16);
  return {
    red: byte(0),
    green: byte(1),
    blue: byte(2),
    alpha: full.length === 8 ? byte(3) / 255 : 1,
  };
}

function parseFunction(name: string, body: string): ColorHsba | undefined {
  const parts = splitArguments(body);
  const isRgb = name.startsWith('rgb');
  const values = parts && readNumbers(parts, isRgb ? RGB_SCALES : HUE_SCALES);
  if (!values) {
    return undefined;
  }
  if (isRgb) {
    return rgbColor(values);
  }
  return name.startsWith('hsl') ? hslColor(values) : hsbColor(values);
}

/** Splits `a, b, c, d` and `a b c / d`; mixing the two syntaxes is rejected. */
function splitArguments(body: string): string[] | undefined {
  const trimmed = body.trim();
  const parts = trimmed.includes(',')
    ? trimmed.split(',').map((part) => part.trim())
    : splitSpaceArguments(trimmed);
  if (!parts || parts.some((part) => !part)) {
    return undefined;
  }
  return parts.length === 3 || parts.length === 4 ? parts : undefined;
}

function splitSpaceArguments(body: string) {
  const [channels, alpha, extra] = body.split('/').map((part) => part.trim());
  if (extra !== undefined) {
    return undefined;
  }
  const values = channels.split(/\s+/);
  if (alpha === undefined) {
    return values;
  }
  return values.length === 3 && alpha ? [...values, alpha] : undefined;
}

/** Three channels and an alpha (default 1), or `undefined` if any is not a number. */
function readNumbers(parts: readonly string[], scales: readonly number[]) {
  const values = parts.map((part, index) => parseNumber(part, scales[index]));
  if (values.some((value) => value === undefined)) {
    return undefined;
  }
  const [first, second, third, alpha = 1] = values as number[];
  return [first, second, third, clamp(alpha, 0, 1)] as const;
}

/** Plain numbers, or percentages scaled to `percentScale`. */
function parseNumber(text: string, percentScale: number) {
  const match = NUMBER.exec(text);
  if (!match) {
    return undefined;
  }
  const value = Number(match[1]);
  return match[2] === '%' ? (value / 100) * percentScale : value;
}

type ColorArguments = readonly [number, number, number, number];

function rgbColor([red, green, blue, alpha]: ColorArguments) {
  return rgbaToHsba({
    red: clamp(red, 0, 255),
    green: clamp(green, 0, 255),
    blue: clamp(blue, 0, 255),
    alpha,
  });
}

function hslColor([hue, saturation, lightness, alpha]: ColorArguments) {
  return hslaToHsba({
    hue: wrapHue(hue),
    saturation: clamp(saturation, 0, 100),
    lightness: clamp(lightness, 0, 100),
    alpha,
  });
}

function hsbColor([hue, saturation, brightness, alpha]: ColorArguments) {
  return {
    hue: wrapHue(hue),
    saturation: clamp(saturation, 0, 100),
    brightness: clamp(brightness, 0, 100),
    alpha,
  };
}

function wrapHue(hue: number) {
  return ((hue % 360) + 360) % 360;
}

let probe: CanvasRenderingContext2D | null | undefined;

/** Browser fallback: the 2D canvas converts any supported CSS color to sRGB. */
function resolveCssColor(text: string): ColorHsba | undefined {
  if (!isResolvableCss(text)) {
    return undefined;
  }
  probe ??= document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true });
  if (!probe) {
    return undefined;
  }
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = text;
  probe.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = probe.getImageData(0, 0, 1, 1).data;
  return rgbaToHsba({ red, green, blue, alpha: alpha / 255 });
}

/** CSS-wide keywords are valid `color` values but name no color. */
function isResolvableCss(text: string) {
  if (CSS_WIDE_KEYWORDS.has(text.toLowerCase())) {
    return false;
  }
  if (typeof document === 'undefined' || typeof CSS === 'undefined') {
    return false;
  }
  return Boolean(CSS.supports?.('color', text));
}
