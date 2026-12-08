import { formatColor } from './color-format';
import {
  getColorChannel,
  isRgbChannel,
  setChannelPosition,
  type ColorChannel,
  type ColorFormat,
  type ColorHsba,
} from './color-space';

/** Value shown in a channel field: whole numbers, two decimals for alpha. */
export function channelDisplay(
  color: ColorHsba,
  channel: ColorChannel,
  format: ColorFormat,
) {
  const value = getColorChannel(color, channel, format);
  const rounded =
    channel === 'alpha' ? Math.round(value * 100) / 100 : Math.round(value);
  return String(rounded);
}

/** Spoken value: units make sliders understandable without the visual track. */
export function channelValueText(
  color: ColorHsba,
  channel: ColorChannel,
  format: ColorFormat,
) {
  const value = getColorChannel(color, channel, format);
  if (channel === 'hue') {
    return `${Math.round(value)}°`;
  }
  if (channel === 'alpha') {
    return `${Math.round(value * 100)}%`;
  }
  if (isRgbChannel(channel)) {
    return String(Math.round(value));
  }
  return `${Math.round(value)}%`;
}

/** Seven samples are exact for hue (one per sextant) and the linear channels. */
const GRADIENT_STOPS = 7;

/** Hue previews use full saturation and brightness so gray colors still show a rainbow. */
const VIVID: ColorHsba = { hue: 0, saturation: 100, brightness: 100, alpha: 1 };

/** CSS gradient that previews a channel across its range. */
export function channelGradient(
  color: ColorHsba,
  channel: ColorChannel,
  format: ColorFormat,
  direction = 'to right',
) {
  const base = previewBase(color, channel);
  const stops = Array.from({ length: GRADIENT_STOPS }, (_, index) => {
    const position = index / (GRADIENT_STOPS - 1);
    const sample = setChannelPosition(base, channel, position, format);
    return formatColor(sample, 'css');
  });
  return `linear-gradient(${direction}, ${stops.join(', ')})`;
}

function previewBase(color: ColorHsba, channel: ColorChannel) {
  if (channel === 'hue') {
    return VIVID;
  }
  return channel === 'alpha' ? color : { ...color, alpha: 1 };
}
