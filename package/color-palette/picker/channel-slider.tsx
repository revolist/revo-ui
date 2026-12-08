/** @jsxImportSource preact */
import { h } from 'preact';
import { channelGradient, channelValueText } from './channel-text';
import { formatColor } from './color-format';
import {
  COLOR_CHANNEL_RANGES,
  getChannelPosition,
  getColorChannel,
  keySteps,
  setColorChannel,
  stepColorChannel,
  type ColorChannel,
  type ColorFormat,
  type ColorHsba,
} from './color-space';
import type { ColorChange, ColorChangePhase, ColorPickerLabels } from './types';

type Orientation = 'horizontal' | 'vertical';

export interface ChannelSliderProps {
  readonly color: ColorHsba;
  readonly channel: ColorChannel;
  readonly format: ColorFormat;
  readonly labels: ColorPickerLabels;
  readonly orientation?: Orientation;
  /** Shows the channel name and value beside the track. */
  readonly showLabel?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly invalid?: boolean;
  readonly describedBy?: string;
  readonly id?: string;
  readonly onChange: ColorChange;
}

const PAGE_KEYS: Readonly<Record<string, number>> = {
  PageUp: 1,
  PageDown: -1,
};

const ARROW_KEYS: Readonly<Record<string, number>> = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
};

/**
 * Large steps the native range lacks: Shift+Arrow and Page Up/Down move by
 * the channel's page step. Plain arrows, Home and End stay native.
 */
export function sliderKeyColor(
  color: ColorHsba,
  channel: ColorChannel,
  format: ColorFormat,
  event: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
) {
  const arrow = event.shiftKey ? ARROW_KEYS[event.key] : undefined;
  const direction = PAGE_KEYS[event.key] ?? arrow;
  if (direction === undefined) {
    return undefined;
  }
  const steps = direction * keySteps(channel, true);
  return stepColorChannel(color, channel, steps, format);
}

/** Track gradient, thumb position and thumb color as CSS custom properties. */
function sliderStyle(props: ChannelSliderProps, orientation: Orientation) {
  const { color, channel, format } = props;
  const direction = orientation === 'vertical' ? 'to top' : 'to right';
  const thumbColor = channel === 'alpha' ? color : { ...color, alpha: 1 };
  return {
    '--rv-color-slider-track': channelGradient(
      color,
      channel,
      format,
      direction,
    ),
    '--rv-color-slider-position': getChannelPosition(color, channel, format),
    '--rv-color-thumb-color': formatColor(thumbColor, 'css'),
  };
}

/**
 * Native range inputs keep platform gestures (including mobile screen-reader
 * swipes) working. The visible track is a gradient behind a transparent input.
 */
export function ChannelSlider(props: ChannelSliderProps) {
  const { color, channel, format, labels } = props;
  const orientation = props.orientation ?? 'horizontal';
  const labelId = props.showLabel && props.id ? `${props.id}-label` : undefined;
  const checkerboard = channel === 'alpha' ? ' rv-color-checkerboard' : '';
  return (
    <div
      class="rv-color-slider"
      data-part="channel-slider"
      data-channel={channel}
      data-orientation={orientation}
      data-disabled={props.disabled || undefined}
      data-readonly={props.readOnly || undefined}
      style={sliderStyle(props, orientation)}
    >
      {props.showLabel ? (
        <span class="rv-color-slider__label" id={labelId}>
          {labels[channel]}
        </span>
      ) : null}
      <span class={`rv-color-slider__track${checkerboard}`}>
        <SliderInput {...props} orientation={orientation} labelId={labelId} />
      </span>
      {props.showLabel ? (
        <span class="rv-color-slider__value" aria-hidden="true">
          {channelValueText(color, channel, format)}
        </span>
      ) : null}
    </div>
  );
}

type SliderInputProps = ChannelSliderProps & { readonly labelId?: string };

function SliderInput(props: SliderInputProps) {
  const { color, channel, format } = props;
  const range = COLOR_CHANNEL_RANGES[channel];
  const value = getColorChannel(color, channel, format);

  const applyInput = (event: Event, phase: ColorChangePhase) => {
    const input = event.currentTarget as HTMLInputElement;
    if (props.readOnly) {
      // Read-only ranges cannot block native input; restore the shown value.
      input.value = String(value);
      return;
    }
    const next = setColorChannel(color, channel, Number(input.value), format);
    props.onChange(next, phase);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const next =
      !props.readOnly && sliderKeyColor(color, channel, format, event);
    if (next) {
      event.preventDefault();
      props.onChange(next, 'end');
    }
  };

  return (
    <input
      id={props.id}
      type="range"
      class="rv-color-slider__input"
      min={range.min}
      max={range.max}
      step={range.step}
      value={value}
      disabled={props.disabled}
      aria-label={props.labelId ? undefined : props.labels[channel]}
      aria-labelledby={props.labelId}
      aria-valuetext={channelValueText(color, channel, format)}
      aria-orientation={props.orientation}
      aria-readonly={props.readOnly || undefined}
      aria-invalid={props.invalid || undefined}
      aria-describedby={props.describedBy}
      onInput={(event) => applyInput(event, 'change')}
      onChange={(event) => applyInput(event, 'end')}
      onKeyDown={onKeyDown}
    />
  );
}
