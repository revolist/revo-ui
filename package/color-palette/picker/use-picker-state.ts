import { useEffect, useRef, useState } from 'preact/hooks';
import { formatColor, hexValue, parseColor } from './color-format';
import {
  BLACK,
  isSameColor,
  type ColorFormat,
  type ColorHsba,
} from './color-space';
import type { ColorChangePhase, ColorValueChangeDetails } from './types';

export interface PickerStateOptions {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly format?: ColorFormat;
  readonly defaultFormat?: ColorFormat;
  readonly locked: boolean;
  readonly onChange?: (value: string | undefined) => void;
  readonly onValueChange?: (details: ColorValueChangeDetails) => void;
  readonly onValueChangeEnd?: (details: ColorValueChangeDetails) => void;
  readonly onFormatChange?: (format: ColorFormat) => void;
}

export function colorDetails(
  color: ColorHsba,
  format: ColorFormat,
): ColorValueChangeDetails {
  return {
    value: color,
    valueAsString: formatColor(color, format),
    hex: hexValue(color),
  };
}

function sameHsba(a: ColorHsba, b: ColorHsba) {
  return (
    a.hue === b.hue &&
    a.saturation === b.saturation &&
    a.brightness === b.brightness &&
    a.alpha === b.alpha
  );
}

/** Format of `valueAsString`, the format select and HSL areas. */
function useFormatState(options: PickerStateOptions) {
  const [ownFormat, setOwnFormat] = useState<ColorFormat>(
    options.defaultFormat ?? 'rgba',
  );
  const format = options.format ?? ownFormat;
  const change = (next: ColorFormat) => {
    if (next === format) {
      return;
    }
    setOwnFormat(next);
    options.onFormatChange?.(next);
  };
  return { format, change };
}

/** Every edit reaches `onValueChange` and `onChange`; finished ones also `onValueChangeEnd`. */
function notifyChange(
  options: PickerStateOptions,
  details: ColorValueChangeDetails,
  changed: boolean,
  phase: ColorChangePhase,
) {
  if (changed) {
    options.onValueChange?.(details);
    options.onChange?.(details.hex.toLowerCase());
  }
  if (phase === 'end') {
    options.onValueChangeEnd?.(details);
  }
}

/**
 * Keeps the edited color locally so dragging stays smooth even when the
 * host only accepts `onChange` updates. A `value` prop that names another
 * color replaces it; one that names the same color keeps the local hue,
 * which a hex round trip would lose for grays.
 */
export function usePickerState(options: PickerStateOptions) {
  const [color, setColor] = useState(
    () => parseColor(options.value ?? options.defaultValue) ?? BLACK,
  );
  const { format, change: changeFormat } = useFormatState(options);
  const latest = useRef(color);
  latest.current = color;

  useEffect(() => {
    const parsed = parseColor(options.value);
    if (parsed && !isSameColor(parsed, latest.current)) {
      setColor(parsed);
    }
  }, [options.value]);

  /** An unchanged color still reports `end`, so hosts can commit a drag. */
  const change = (next: ColorHsba, phase: ColorChangePhase) => {
    const changed = !sameHsba(next, latest.current);
    if (options.locked || (!changed && phase === 'change')) {
      return;
    }
    if (changed) {
      latest.current = next;
      setColor(next);
    }
    notifyChange(options, colorDetails(next, format), changed, phase);
  };

  /** Form reset restores the first color without reporting a user edit. */
  const reset = () => {
    const initial = parseColor(options.defaultValue ?? options.value) ?? BLACK;
    latest.current = initial;
    setColor(initial);
  };

  return { color, format, change, changeFormat, reset };
}

export type PickerState = ReturnType<typeof usePickerState>;

export interface OpenStateOptions {
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}

export function useOpenState(options: OpenStateOptions) {
  const [ownOpen, setOwnOpen] = useState(options.defaultOpen ?? false);
  const open = options.open ?? ownOpen;
  const report = (next: boolean) => {
    if (next === open) {
      return;
    }
    setOwnOpen(next);
    options.onOpenChange?.(next);
  };
  return { open, report };
}

/** Field errors from every channel input that holds unreadable text. */
export function useInputErrors() {
  const failed = useRef(new Set<string>());
  const [count, setCount] = useState(0);
  const report = (key: string, isFailed: boolean) => {
    const had = failed.current.has(key);
    if (had === isFailed) {
      return;
    }
    if (isFailed) {
      failed.current.add(key);
    } else {
      failed.current.delete(key);
    }
    setCount(failed.current.size);
  };
  return { hasError: count > 0, report };
}
