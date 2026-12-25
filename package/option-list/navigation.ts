export interface ListOption {
  readonly disabled?: boolean;
}

/** How far Page Up and Page Down move. */
const PAGE_SIZE = 10;

/** The first enabled option from an index on in one direction, or a fallback. */
function findEnabled(
  options: readonly ListOption[],
  start: number,
  direction: 1 | -1,
  fallback = -1,
): number {
  for (
    let index = start;
    index >= 0 && index < options.length;
    index += direction
  ) {
    if (!options[index].disabled) {
      return index;
    }
  }
  return fallback;
}

/**
 * The option a navigation key leads to, skipping disabled ones. Undefined means
 * the key does not navigate; -1 means no option is enabled.
 */
export function optionIndexForKey<Option>(
  key: string,
  options: readonly (Option & ListOption)[],
  current: number,
  wrap = true,
): number | undefined {
  const end = options.length - 1;
  const first = findEnabled(options, 0, 1);
  const last = findEnabled(options, end, -1);
  switch (key) {
    case 'Home':
      return first;
    case 'End':
      return last;
    case 'ArrowDown':
      return findEnabled(options, current + 1, 1, wrap ? first : last);
    case 'ArrowUp':
      return findEnabled(
        options,
        current < 0 ? end : current - 1,
        -1,
        wrap ? last : first,
      );
    case 'PageDown':
      return findEnabled(options, Math.min(current + PAGE_SIZE, end), 1, last);
    case 'PageUp':
      return findEnabled(options, Math.max(current - PAGE_SIZE, 0), -1, first);
    default:
      return undefined;
  }
}

/** Text fields keep the keys that type text or move the text cursor. */
export function isTextFieldKey(event: KeyboardEvent): boolean {
  const target = event.target as Element | null;
  return (
    !!target?.matches?.('input, textarea, [contenteditable="true"]') &&
    (event.key.length === 1 || event.key === 'Home' || event.key === 'End')
  );
}

/** A key pressed while an input method composes text belongs to that text. */
export function isComposing(event: KeyboardEvent): boolean {
  // Safari reports the key that ends a composition only through its key code.
  return event.isComposing || event.keyCode === 229;
}

/** Ignore repeated, claimed, and IME Escape presses. */
export function acceptsEscape(event: KeyboardEvent): boolean {
  return (
    event.key === 'Escape' &&
    !event.defaultPrevented &&
    !event.repeat &&
    !isComposing(event)
  );
}

/** Escape, or Alt with Up as in native selects, closes an open list. */
export function closesOptionList(event: KeyboardEvent): boolean {
  return acceptsEscape(event) || (event.altKey && event.key === 'ArrowUp');
}

/** Finds the list's scroller without treating the page as a list scroller. */
export function scrollContainer(list: HTMLElement): HTMLElement | undefined {
  const { body, documentElement, defaultView } = list.ownerDocument;
  for (
    let node: HTMLElement | null = list;
    node && node !== body && node !== documentElement;
    node = node.parentElement
  ) {
    const overflow = defaultView?.getComputedStyle(node).overflowY ?? '';
    if (/auto|scroll|overlay/.test(overflow)) {
      return node;
    }
  }
  return undefined;
}

/** Scrolls only the list's scroller, never the surrounding page. */
export function revealOption(
  list: HTMLElement | null,
  id: string | undefined,
): void {
  const option = id && list?.ownerDocument.getElementById(id);
  if (!list || !option) {
    return;
  }
  const box = scrollContainer(list);
  if (!box) {
    return;
  }
  const bounds = box.getBoundingClientRect();
  const visibleTop = bounds.top + box.clientTop;
  const visibleBottom = visibleTop + box.clientHeight;
  const { top, bottom } = option.getBoundingClientRect();
  if (top < visibleTop || bottom - top > box.clientHeight) {
    box.scrollTop += top - visibleTop;
  } else if (bottom > visibleBottom) {
    box.scrollTop += bottom - visibleBottom;
  }
}
