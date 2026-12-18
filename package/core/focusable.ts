/** Elements that Tab can reach inside a root, in document order. */
export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], area[href], button:not([disabled]), ' +
        'input:not([disabled]):not([type="hidden"]), select:not([disabled]), ' +
        'textarea:not([disabled]), iframe, object, embed, ' +
        'summary, audio[controls], video[controls], ' +
        '[contenteditable]:not([contenteditable="false"]), ' +
        '[tabindex]:not([tabindex="-1"])',
    ),
  ).filter(
    (element) =>
      !element.hidden &&
      !element.closest('[hidden], [inert], [aria-hidden="true"]') &&
      !element.matches('[tabindex="-1"], :disabled, input[type="hidden"]'),
  );
}

/**
 * Keeps focus in a field whose focused chip button is about to be removed:
 * on the next chip, else the previous one, else the field.
 */
export function focusBesideRemoved(button: HTMLElement, field: HTMLElement) {
  if (field.ownerDocument.activeElement !== button) {
    return;
  }
  const buttons = getFocusableElements(field).filter(
    (element) => element.tagName === 'BUTTON',
  );
  const index = buttons.indexOf(button);
  (buttons[index + 1] ?? buttons[index - 1] ?? field).focus({
    preventScroll: true,
  });
}
