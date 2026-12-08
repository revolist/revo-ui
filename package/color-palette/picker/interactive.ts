/**
 * Native controls inherit `disabled` from an ancestor `<fieldset disabled>`;
 * the area thumb is a `div`, so it checks the same condition itself.
 */
export function isInteractive(element: Element | null | undefined) {
  return !element?.closest('fieldset:disabled');
}
