/** @jsxImportSource preact */
import { h, type RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import {
  AREA_CANVAS_SIZE,
  areaGradient,
  paintArea,
  type AreaAxes,
} from './area-background';
import { channelValueText } from './channel-text';
import { formatColor } from './color-format';
import {
  clamp,
  COLOR_CHANNEL_RANGES,
  getChannelPosition,
  getColorChannel,
  keySteps,
  setChannelPosition,
  stepColorChannel,
  type ColorHsba,
} from './color-space';
import { isInteractive } from './interactive';
import type { ColorChange, ColorPickerLabels } from './types';

export interface ColorAreaProps {
  readonly color: ColorHsba;
  readonly axes: AreaAxes;
  readonly labels: ColorPickerLabels;
  readonly showDots?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly invalid?: boolean;
  readonly rtl?: boolean;
  readonly describedBy?: string;
  readonly thumbId?: string;
  readonly onChange: ColorChange;
}

type AreaKey = { axis: 'x' | 'y'; direction: number; page?: boolean };

/** Page Up and Page Down move the horizontal channel by a page step. */
const AREA_KEYS: Readonly<Record<string, AreaKey>> = {
  ArrowRight: { axis: 'x', direction: 1 },
  ArrowLeft: { axis: 'x', direction: -1 },
  ArrowUp: { axis: 'y', direction: 1 },
  ArrowDown: { axis: 'y', direction: -1 },
  PageUp: { axis: 'x', direction: 1, page: true },
  PageDown: { axis: 'x', direction: -1, page: true },
};

/** Next color for a key press, or `undefined` when the key is not handled. */
export function areaKeyColor(
  color: ColorHsba,
  axes: AreaAxes,
  event: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
  rtl = false,
) {
  if (event.key === 'Home' || event.key === 'End') {
    const position = event.key === 'Home' ? 0 : 1;
    return setChannelPosition(color, axes.x, position, axes.format);
  }
  const key = AREA_KEYS[event.key];
  if (!key) {
    return undefined;
  }
  const channel = key.axis === 'x' ? axes.x : axes.y;
  const mirrored = rtl && key.axis === 'x' && !key.page ? -1 : 1;
  const steps = keySteps(channel, Boolean(key.page || event.shiftKey));
  return stepColorChannel(
    color,
    channel,
    key.direction * mirrored * steps,
    axes.format,
  );
}

/** Pointer position inside the area: x from the start edge, y from the bottom. */
function pointerPosition(event: PointerEvent, area: Element, rtl: boolean) {
  const rect = area.getBoundingClientRect();
  const across = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const down = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  return { x: rtl ? 1 - across : across, y: 1 - down };
}

interface PointerOptions {
  readonly area: RefObject<HTMLDivElement>;
  readonly thumb: RefObject<HTMLDivElement>;
  readonly latest: { current: ColorHsba };
  readonly axes: AreaAxes;
  readonly rtl: boolean;
  readonly canEdit: () => boolean;
  readonly onChange: ColorChange;
}

/** Pointer capture keeps a drag tracking after it leaves the area. */
function useAreaPointer(options: PointerOptions) {
  const dragging = useRef(false);
  const { axes } = options;

  const colorAt = (event: PointerEvent) => {
    const { x, y } = pointerPosition(event, options.area.current!, options.rtl);
    const withX = setChannelPosition(
      options.latest.current,
      axes.x,
      x,
      axes.format,
    );
    return setChannelPosition(withX, axes.y, y, axes.format);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || !options.canEdit()) {
      return;
    }
    event.preventDefault();
    options.thumb.current?.focus({ preventScroll: true });
    options.area.current?.setPointerCapture?.(event.pointerId);
    dragging.current = true;
    options.onChange(colorAt(event), 'change');
  };

  const onPointerMove = (event: PointerEvent) => {
    if (dragging.current) {
      options.onChange(colorAt(event), 'change');
    }
  };

  const endDrag = () => {
    if (!dragging.current) {
      return;
    }
    dragging.current = false;
    options.onChange(options.latest.current, 'end');
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onLostPointerCapture: endDrag,
  };
}

export function ColorArea(props: ColorAreaProps) {
  const { color, axes, rtl = false } = props;
  const area = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const latest = useRef(color);
  latest.current = color;
  const gradient = areaGradient(color, axes);
  const usesAlpha = axes.x === 'alpha' || axes.y === 'alpha';
  const canEdit = () =>
    !props.disabled && !props.readOnly && isInteractive(thumb.current);
  const pointer = useAreaPointer({
    area,
    thumb,
    latest,
    axes,
    rtl,
    canEdit,
    onChange: props.onChange,
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const next = canEdit() && areaKeyColor(latest.current, axes, event, rtl);
    if (next) {
      event.preventDefault();
      props.onChange(next, 'end');
    }
  };

  return (
    <div
      ref={area}
      class={`rv-color-area${usesAlpha ? ' rv-color-checkerboard' : ''}`}
      data-part="area"
      data-disabled={props.disabled || undefined}
      data-readonly={props.readOnly || undefined}
      data-invalid={props.invalid || undefined}
      data-x-channel={axes.x}
      data-y-channel={axes.y}
      style={gradient ? { backgroundImage: gradient } : undefined}
      {...pointer}
    >
      {gradient ? null : <AreaCanvas color={color} axes={axes} />}
      {props.showDots ? (
        <span class="rv-color-area__dots" aria-hidden="true" />
      ) : null}
      <AreaThumb {...props} thumbRef={thumb} onKeyDown={onKeyDown} />
    </div>
  );
}

/** Paints channel pairs that have no exact CSS gradient. */
function AreaCanvas({ color, axes }: { color: ColorHsba; axes: AreaAxes }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (canvas.current) {
      paintArea(canvas.current, color, axes);
    }
  });
  return (
    <canvas
      ref={canvas}
      class="rv-color-area__canvas"
      width={AREA_CANVAS_SIZE}
      height={AREA_CANVAS_SIZE}
      aria-hidden="true"
    />
  );
}

type AreaThumbProps = ColorAreaProps & {
  readonly thumbRef: RefObject<HTMLDivElement>;
  readonly onKeyDown: (event: KeyboardEvent) => void;
};

/** Places the thumb and paints it with the opaque color. */
function thumbStyle(color: ColorHsba, axes: AreaAxes, rtl = false) {
  const x = getChannelPosition(color, axes.x, axes.format);
  const y = getChannelPosition(color, axes.y, axes.format);
  return {
    left: `${(rtl ? 1 - x : x) * 100}%`,
    top: `${(1 - y) * 100}%`,
    '--rv-color-thumb-color': formatColor({ ...color, alpha: 1 }, 'css'),
  };
}

/** Speaks both channels, for example "Saturation 70%, Brightness 40%". */
function thumbValueText(props: AreaThumbProps) {
  const { color, axes, labels } = props;
  return [axes.x, axes.y]
    .map((channel) => {
      const value = channelValueText(color, channel, axes.format);
      return `${labels[channel]} ${value}`;
    })
    .join(', ');
}

/**
 * One focusable slider for both axes. `aria-valuenow` follows the
 * horizontal channel; `aria-valuetext` speaks both channels.
 */
function AreaThumb(props: AreaThumbProps) {
  const { color, axes, labels } = props;
  const xRange = COLOR_CHANNEL_RANGES[axes.x];
  const xValue = getColorChannel(color, axes.x, axes.format);
  return (
    <div
      ref={props.thumbRef}
      id={props.thumbId}
      class="rv-color-area__thumb"
      data-part="area-thumb"
      role="slider"
      tabIndex={props.disabled ? -1 : 0}
      aria-label={labels.area}
      aria-roledescription={labels.areaRoleDescription}
      aria-valuemin={xRange.min}
      aria-valuemax={xRange.max}
      aria-valuenow={Math.round(xValue * 100) / 100}
      aria-valuetext={thumbValueText(props)}
      aria-disabled={props.disabled || undefined}
      aria-readonly={props.readOnly || undefined}
      aria-invalid={props.invalid || undefined}
      aria-describedby={props.describedBy}
      style={thumbStyle(color, axes, props.rtl)}
      onKeyDown={props.onKeyDown}
    />
  );
}
