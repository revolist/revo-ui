import {
  hsbaToRgba,
  setChannelPosition,
  type ColorChannel,
  type ColorFormat,
  type ColorHsba,
  type ColorRgba,
} from './color-space';

export interface AreaAxes {
  readonly x: ColorChannel;
  readonly y: ColorChannel;
  readonly format: ColorFormat;
}

/**
 * Exact CSS gradients for the two classic areas. Any other channel pair is
 * painted on a canvas by `paintArea`, so this returns `undefined` for it.
 */
export function areaGradient(color: ColorHsba, { x, y, format }: AreaAxes) {
  if (x !== 'saturation') {
    return undefined;
  }
  const pure = `hsl(${color.hue} 100% 50%)`;
  if (y === 'brightness' && format !== 'hsla') {
    return `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})`;
  }
  if (y === 'lightness' && format === 'hsla') {
    return (
      'linear-gradient(to bottom, #fff, rgb(255 255 255 / 0) 50%, rgb(0 0 0 / 0) 50%, #000), ' +
      `linear-gradient(to right, hsl(${color.hue} 0% 50%), ${pure})`
    );
  }
  return undefined;
}

/** Low-resolution paint; CSS scales it smoothly and it redraws in ~1 ms. */
export const AREA_CANVAS_SIZE = 48;

/** Paints the area row by row, from the y channel's maximum at the top. */
export function paintArea(
  canvas: HTMLCanvasElement,
  color: ColorHsba,
  { x, y, format }: AreaAxes,
) {
  const context = canvas.getContext('2d');
  if (!context) {
    return;
  }
  const size = AREA_CANVAS_SIZE;
  const last = size - 1;
  const image = context.createImageData(size, size);
  for (let row = 0; row < size; row += 1) {
    const rowColor = setChannelPosition(color, y, 1 - row / last, format);
    for (let column = 0; column < size; column += 1) {
      const pixel = setChannelPosition(rowColor, x, column / last, format);
      writePixel(image.data, row * size + column, hsbaToRgba(pixel));
    }
  }
  context.putImageData(image, 0, 0);
}

function writePixel(data: Uint8ClampedArray, index: number, rgba: ColorRgba) {
  const offset = index * 4;
  data[offset] = rgba.red;
  data[offset + 1] = rgba.green;
  data[offset + 2] = rgba.blue;
  data[offset + 3] = rgba.alpha * 255;
}
