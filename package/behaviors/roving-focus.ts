import { isComposing } from '../option-list/navigation';

export interface RovingFocusOptions {
  items: () => readonly HTMLElement[];
  orientation?: 'horizontal' | 'vertical';
  direction?: 'ltr' | 'rtl';
  wrap?: boolean;
  /** Disable tabindex management when the host already owns tab stops. */
  manageTabIndex?: boolean;
}

type RovingKey = 'Home' | 'End' | 'ArrowUp' | 'ArrowDown';

function navigationClaimed(event: KeyboardEvent): boolean {
  return (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    isComposing(event)
  );
}

/** Normalize the navigation keys while leaving claimed keys with their owner. */
export function rovingNavigationKey(
  event: KeyboardEvent,
  root: Element,
  orientation: 'horizontal' | 'vertical' | 'both' = 'vertical',
  direction?: 'ltr' | 'rtl',
): RovingKey | undefined {
  if (navigationClaimed(event)) {
    return;
  }
  const { key } = event;
  switch (key) {
    case 'Home':
    case 'End':
      return key;
    case 'ArrowUp':
    case 'ArrowDown':
      return orientation !== 'horizontal' ? key : undefined;
    case 'ArrowLeft':
    case 'ArrowRight': {
      if (orientation === 'vertical') {
        return;
      }
      const flow =
        direction ??
        root.ownerDocument.defaultView?.getComputedStyle(root).direction;
      return key === (flow === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
        ? 'ArrowDown'
        : 'ArrowUp';
    }
  }
}

function enabled(item: HTMLElement) {
  return (
    !item.matches(':disabled, [aria-disabled="true"]') &&
    !item.closest('[hidden], [inert], [aria-hidden="true"]')
  );
}

export function rovingFocusIndex(
  key: RovingKey,
  current: number,
  count: number,
  wrap = true,
) {
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return count - 1;
  }
  if (key === 'ArrowDown') {
    if (current < count - 1) {
      return current + 1;
    }
    return wrap ? 0 : count - 1;
  }
  if (current > 0) {
    return current - 1;
  }
  return current < 0 || wrap ? count - 1 : 0;
}

/** Binds arrow/Home/End navigation to framework-owned DOM elements. */
export function attachRovingFocus(
  root: HTMLElement,
  options: RovingFocusOptions,
) {
  const original = new Map<HTMLElement, string | null>();
  let active: HTMLElement | undefined;

  const items = () => options.items().filter((item) => root.contains(item));

  function refresh() {
    if (options.manageTabIndex !== false) {
      const scope = root.getRootNode() as Document | ShadowRoot;
      active = updateTabStops(items(), original, active, scope.activeElement);
    }
  }

  function keydown(event: KeyboardEvent) {
    const key = rovingNavigationKey(
      event,
      root,
      options.orientation,
      options.direction,
    );
    if (!key) {
      return;
    }
    const eligible = items().filter(enabled);
    const origin = event.composedPath()[0];
    const current = eligible.findIndex((item) => item === origin);
    if (origin !== root && current < 0) {
      return;
    }
    const index = rovingFocusIndex(key, current, eligible.length, options.wrap);
    const next = eligible[index];
    if (!next) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    next.focus();
  }

  root.addEventListener('keydown', keydown);
  if (options.manageTabIndex !== false) {
    root.addEventListener('focusin', refresh);
  }
  refresh();

  return {
    refresh,
    destroy() {
      root.removeEventListener('keydown', keydown);
      root.removeEventListener('focusin', refresh);
      for (const [item, value] of original) {
        restore(item, value);
      }
      original.clear();
    },
  };
}

function restore(item: HTMLElement, value: string | null) {
  if (value === null) {
    item.removeAttribute('tabindex');
  } else {
    item.setAttribute('tabindex', value);
  }
}

function updateTabStops(
  current: readonly HTMLElement[],
  original: Map<HTMLElement, string | null>,
  active: HTMLElement | undefined,
  focusedElement?: Element | null,
) {
  const present = new Set(current);
  for (const [item, value] of original) {
    if (!present.has(item)) {
      restore(item, value);
      original.delete(item);
    }
  }
  const available = active && present.has(active) && enabled(active);
  const focused = current.find(
    (item) => item === focusedElement && enabled(item),
  );
  const stop = focused ?? (available ? active : current.find(enabled));
  for (const item of current) {
    const previous = item.getAttribute('tabindex');
    if (!original.has(item)) {
      original.set(item, previous);
    }
    const next = item === stop ? '0' : '-1';
    if (previous !== next) {
      item.setAttribute('tabindex', next);
    }
  }
  return stop;
}
