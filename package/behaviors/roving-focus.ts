import { isComposing } from '../option-list/navigation';

export interface RovingFocusOptions {
  items: () => readonly HTMLElement[];
  orientation?: 'horizontal' | 'vertical';
  direction?: 'ltr' | 'rtl';
  wrap?: boolean;
  /** Disable tabindex management when the host already owns tab stops. */
  manageTabIndex?: boolean;
}

function navigationKey(
  event: KeyboardEvent,
  options: RovingFocusOptions,
  root: HTMLElement,
) {
  if (event.key === 'Home' || event.key === 'End') {
    return event.key;
  }
  if (options.orientation !== 'horizontal') {
    return event.key === 'ArrowUp' || event.key === 'ArrowDown'
      ? event.key
      : undefined;
  }
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
    return;
  }
  const direction =
    options.direction ??
    root.ownerDocument.defaultView?.getComputedStyle(root).direction;
  const forward =
    event.key === (direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
  return forward ? 'ArrowDown' : 'ArrowUp';
}

function enabled(item: HTMLElement) {
  return (
    !item.matches(':disabled, [aria-disabled="true"]') &&
    !item.closest('[hidden], [inert], [aria-hidden="true"]')
  );
}

function skipNavigation(event: KeyboardEvent): boolean {
  return (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    isComposing(event)
  );
}

function nextItem(key: string, current: number, count: number, wrap: boolean) {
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
      active = updateTabStops(items(), original, active);
    }
  }

  function keydown(event: KeyboardEvent) {
    if (skipNavigation(event)) {
      return;
    }
    const key = navigationKey(event, options, root);
    if (!key) {
      return;
    }
    const eligible = items().filter(enabled);
    const origin = event.composedPath()[0];
    const current = eligible.findIndex((item) => item === origin);
    if (origin !== root && current < 0) {
      return;
    }
    const next =
      eligible[nextItem(key, current, eligible.length, options.wrap !== false)];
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
    (item) => item.matches(':focus') && enabled(item),
  );
  const stop = focused ?? (available ? active : current.find(enabled));
  for (const item of current) {
    if (!original.has(item)) {
      original.set(item, item.getAttribute('tabindex'));
    }
    item.tabIndex = item === stop ? 0 : -1;
  }
  return stop;
}
