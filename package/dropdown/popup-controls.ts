import { getFocusableElements } from '../core/focusable';

/**
 * The control beside the options, such as "Retry", that Tab reaches before it
 * leaves the popup. `from` is where focus is now.
 */
export function nextPopupControl(
  popup: HTMLElement,
  from: Element,
  backwards: boolean,
): HTMLElement | undefined {
  const side = backwards
    ? Node.DOCUMENT_POSITION_PRECEDING
    : Node.DOCUMENT_POSITION_FOLLOWING;
  const controls = getFocusableElements(popup).filter(
    (control) =>
      !control.closest('[role="listbox"]') &&
      from.compareDocumentPosition(control) & side,
  );
  return backwards ? controls.at(-1) : controls[0];
}
