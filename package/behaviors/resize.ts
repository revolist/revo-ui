import { startDragSession } from './drag-session';
import type { InteractionDetails } from './interaction';

export interface ResizeOptions {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  /** Rejects a proposed width without changing the handle's current value. */
  acceptValue?: (value: number) => boolean;
  onChange: (value: number) => void;
  /** Reports the input source and event after an accepted width change. */
  onResize?: (value: number, details: InteractionDetails<'resize'>) => void;
  direction?: 'ltr' | 'rtl';
}
/** Width resize controller. An options reader keeps controlled updates from interrupting a drag. */
export function attachResizeHandle(
  handle: HTMLElement,
  options: ResizeOptions | (() => ResizeOptions),
) {
  const readOptions = typeof options === 'function' ? options : () => options;
  let value = readOptions().value;
  let externalValue = value;
  const currentOptions = () => {
    const current = readOptions();
    if (current.value !== externalValue) {
      externalValue = current.value;
      value = current.value;
    }
    return current;
  };
  let disposeDrag = () => {};
  const set = (next: number, source: 'keyboard' | 'pointer', event: Event) => {
    const current = currentOptions();
    const proposed = Math.min(
      current.max ?? Infinity,
      Math.max(current.min ?? 0, next),
    );
    if (current.acceptValue?.(proposed) === false) {
      return;
    }
    value = proposed;
    handle.setAttribute('aria-valuenow', String(value));
    current.onChange(value);
    current.onResize?.(value, { reason: 'resize', source, event });
  };
  presentResizeHandle(handle, { ...readOptions(), value });
  const keyboard = (event: KeyboardEvent) => {
    const options = currentOptions();
    const next = widthForKey(event.key, value, options);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    set(next, 'keyboard', event);
  };
  const pointer = (event: PointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    disposeDrag();
    const current = currentOptions();
    disposeDrag = trackWidthDrag(handle, event, value, current.direction, set);
  };
  handle.addEventListener('keydown', keyboard);
  handle.addEventListener('pointerdown', pointer);
  return () => {
    disposeDrag();
    handle.removeEventListener('keydown', keyboard);
    handle.removeEventListener('pointerdown', pointer);
  };
}

function presentResizeHandle(handle: HTMLElement, options: ResizeOptions) {
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-label', options.label);
  handle.tabIndex = 0;
  handle.setAttribute('aria-valuenow', String(options.value));
  if (options.min !== undefined) {
    handle.setAttribute('aria-valuemin', String(options.min));
  }
  if (options.max !== undefined) {
    handle.setAttribute('aria-valuemax', String(options.max));
  }
}

function widthForKey(
  key: string,
  value: number,
  options: ResizeOptions,
): number | undefined {
  if (key === 'Home') {
    return options.min;
  }
  if (key === 'End') {
    return options.max;
  }
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') {
    return;
  }
  const sign = options.direction === 'rtl' ? -1 : 1;
  return value + (key === 'ArrowLeft' ? -1 : 1) * sign * (options.step ?? 10);
}

function trackWidthDrag(
  handle: HTMLElement,
  event: PointerEvent,
  initial: number,
  direction: ResizeOptions['direction'],
  set: (width: number, source: 'pointer', event: PointerEvent) => void,
) {
  const sign = direction === 'rtl' ? -1 : 1;
  const start = event.clientX;
  handle.focus({ preventScroll: true });
  return startDragSession(handle, event, {
    onMove: (next) =>
      set(initial + (next.clientX - start) * sign, 'pointer', next),
  });
}
