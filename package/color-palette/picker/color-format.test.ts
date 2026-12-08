import { describe, expect, it } from 'vitest';
import { formatColor, parseColor } from './color-format';
import { getContrastRatio, meetsContrast } from './color-contrast';
import {
  getColorChannel,
  setColorChannel,
  stepColorChannel,
  type ColorHsba,
} from './color-space';

const brand = parseColor('#EB5E41')!;

describe('parseColor', () => {
  it.each([
    ['#eb5e41', '#EB5E41'],
    ['eb5e41', '#EB5E41'],
    ['#f00', '#FF0000'],
    ['rgb(235, 94, 65)', '#EB5E41'],
    ['rgb(235 94 65)', '#EB5E41'],
    ['rgb(100% 0% 0%)', '#FF0000'],
    ['hsl(10.24, 80.95%, 58.82%)', '#EB5E41'],
    ['hsl(120deg 100% 25%)', '#008000'],
    ['hsb(0, 100%, 100%)', '#FF0000'],
    ['hsva(240, 100%, 50%, 1)', '#000080'],
  ])('reads %s', (input, hex) => {
    expect(formatColor(parseColor(input)!, 'hex')).toBe(hex);
  });

  it('reads alpha from hex, comma and slash syntax', () => {
    expect(parseColor('#ff000080')!.alpha).toBeCloseTo(0.5, 2);
    expect(parseColor('#f008')!.alpha).toBeCloseTo(0.53, 2);
    expect(parseColor('rgba(0, 0, 0, 0.25)')!.alpha).toBe(0.25);
    expect(parseColor('rgb(0 0 0 / 40%)')!.alpha).toBe(0.4);
  });

  it.each([
    '',
    '   ',
    '#12',
    '#12345',
    'rgb(1, 2)',
    'rgb(1, 2, 3, 4, 5)',
    'rgb(1 2, 3)',
    'rgb(a, b, c)',
    'hsl(0 0% 0% / )',
    'inherit',
    'not a color',
  ])('rejects %j', (input) => {
    expect(parseColor(input)).toBeUndefined();
  });
});

describe('formatColor', () => {
  it('writes every string format', () => {
    const half = { ...brand, alpha: 0.5 };
    expect(formatColor(brand, 'rgba')).toBe('rgba(235, 94, 65, 1)');
    expect(formatColor(brand, 'rgb')).toBe('rgb(235, 94, 65)');
    expect(formatColor(brand, 'hsla')).toBe('hsla(10.24, 80.95%, 58.82%, 1)');
    expect(formatColor(brand, 'hsb')).toBe('hsb(10.24, 72.34%, 92.16%)');
    expect(formatColor(half, 'hexa')).toBe('#EB5E4180');
    expect(formatColor(brand, 'css')).toBe('#EB5E41');
    expect(formatColor(half, 'css')).toBe('rgba(235, 94, 65, 0.5)');
  });
});

describe('channels', () => {
  it('reads HSL saturation only in the hsla format', () => {
    expect(getColorChannel(brand, 'saturation')).toBeCloseTo(72.34, 1);
    expect(getColorChannel(brand, 'saturation', 'hsla')).toBeCloseTo(80.95, 1);
    expect(getColorChannel(brand, 'lightness')).toBeCloseTo(58.82, 1);
    expect(getColorChannel(brand, 'green')).toBeCloseTo(94, 0);
  });

  it('keeps the hue when RGB or lightness edits pass through gray', () => {
    const gray = setColorChannel(brand, 'lightness', 100);
    expect(gray.hue).toBeCloseTo(brand.hue);
    const black: ColorHsba = { ...brand, brightness: 0 };
    expect(setColorChannel(black, 'red', 0).hue).toBeCloseTo(brand.hue);
  });

  it('clamps steps to the channel range', () => {
    const red = parseColor('#ff0000')!;
    expect(stepColorChannel(red, 'hue', -1).hue).toBe(0);
    expect(stepColorChannel(red, 'alpha', 5).alpha).toBe(1);
    expect(stepColorChannel(red, 'alpha', -10).alpha).toBe(0.9);
  });
});

describe('contrast', () => {
  it('uses the WCAG 2 formula', () => {
    expect(getContrastRatio('#000', '#fff')).toBeCloseTo(21);
    expect(getContrastRatio('#facc15', '#fff')!).toBeLessThan(3);
    expect(meetsContrast('#65a30d', '#ffffff', 3)).toBe(true);
    expect(meetsContrast('#767676', '#ffffff')).toBe(true);
    expect(getContrastRatio('nope', '#fff')).toBeUndefined();
  });
});
