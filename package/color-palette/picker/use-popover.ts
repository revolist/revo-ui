import { useEffect, useRef } from 'preact/hooks';

export interface PopoverOptions {
  /** False keeps the popover closed, for example while disabled. */
  readonly enabled: boolean;
  readonly open: boolean;
  readonly autoFocus: boolean;
  readonly onToggle: (open: boolean) => void;
}

const FOCUSABLE =
  '[role="slider"][tabindex="0"], input:not([type="hidden"]):not(:disabled), [role="combobox"][tabindex="0"], button:not(:disabled)';

/**
 * Drives a native `popover="auto"` element: the browser owns light dismiss,
 * top-layer stacking and focus return to the invoking trigger.
 */
export function usePopover(options: PopoverOptions) {
  const ref = useRef<HTMLDivElement>(null);
  const isOpen = () => Boolean(ref.current?.matches?.(':popover-open'));

  useEffect(() => {
    const popover = ref.current;
    if (!popover?.showPopover) {
      return;
    }
    const wanted = options.open && options.enabled;
    if (wanted && !isOpen()) {
      popover.showPopover();
    }
    if (!wanted && isOpen()) {
      popover.hidePopover();
    }
  }, [options.open, options.enabled]);

  const close = () => {
    if (isOpen()) {
      ref.current?.hidePopover();
    }
  };

  const onToggle = (event: Event) => {
    const state = (event as Event & { newState?: string }).newState;
    const opened = state ? state === 'open' : isOpen();
    options.onToggle(opened);
    if (opened && options.autoFocus) {
      focusFirstControl(ref.current);
    }
  };

  /**
   * Escape closes this popover before an enclosing dialog sees the key. A
   * field with unsaved text discards the text instead, and an open select
   * closes only its own list.
   */
  const onKeyDownCapture = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !isOpen()) {
      return;
    }
    if (isInDirtyField(event) || hasOpenSelect(ref.current)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  return { ref, close, onToggle, onKeyDownCapture };
}

function focusFirstControl(popover: HTMLElement | null) {
  popover
    ?.querySelector<HTMLElement>(FOCUSABLE)
    ?.focus({ preventScroll: true });
}

function isInDirtyField(event: Event) {
  const target = event.target as Element | null;
  return Boolean(target?.closest?.('[data-dirty]'));
}

function hasOpenSelect(popover: HTMLElement | null) {
  return Boolean(
    popover?.querySelector('[role="combobox"][aria-expanded="true"]'),
  );
}
