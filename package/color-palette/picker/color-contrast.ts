import { parseColor } from './color-format';
import { hsbaToRgba, type ColorHsba } from './color-space';

type ColorInput = ColorHsba | string;

function toColor(input: ColorInput) {
  return typeof input === 'string' ? parseColor(input) : input;
}

function linear(channel: number) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.x relative luminance of an opaque color, 0 (black) to 1 (white). */
export function getRelativeLuminance(input: ColorInput): number | undefined {
  const color = toColor(input);
  if (!color) {
    return undefined;
  }
  const { red, green, blue } = hsbaToRgba(color);
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

/**
 * WCAG 2.x contrast ratio, 1 to 21. Alpha is ignored, so composite a
 * translucent color over its background before checking it.
 */
export function getContrastRatio(
  foreground: ColorInput,
  background: ColorInput,
): number | undefined {
  const a = getRelativeLuminance(foreground);
  const b = getRelativeLuminance(background);
  if (a === undefined || b === undefined) {
    return undefined;
  }
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Minimum ratios from WCAG 2.2: 4.5 for body text (AA), 3 for large text and
 * user-interface components (AA, 1.4.11), 7 for body text (AAA).
 */
export const WCAG_CONTRAST = {
  text: 4.5,
  largeText: 3,
  nonText: 3,
  enhancedText: 7,
} as const;

export function meetsContrast(
  foreground: ColorInput,
  background: ColorInput,
  minimum: number = WCAG_CONTRAST.text,
): boolean {
  return (getContrastRatio(foreground, background) ?? 0) >= minimum;
}
