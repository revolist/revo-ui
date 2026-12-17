import type { RefObject } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

const INPUT_EVENTS = ['keydown', 'keyup', 'pointermove', 'pointerdown'];

/**
 * Whether the keyboard moves a list's highlight. The highlighted row then needs
 * a focus ring: its background alone is too faint to show focus (WCAG 1.4.11).
 * A ring that followed the pointer would only be noise.
 */
export function useKeyboardHighlight(list: RefObject<HTMLElement>): boolean {
  const [keyboard, setKeyboard] = useState(false);

  useLayoutEffect(() => {
    const element = list.current;
    if (!element) {
      return;
    }
    const { ownerDocument } = element;
    // Focus stays on the list itself or on the field that controls it.
    const drivesList = (target: Element | null) =>
      target === element ||
      target?.getAttribute?.('aria-controls') === element.id;
    const update = (event: Event) =>
      setKeyboard(
        event.type.startsWith('key') && drivesList(event.target as Element),
      );

    // A text field matches :focus-visible even after a click, so it cannot
    // tell how the list was opened; releasing the key does.
    const focused = ownerDocument.activeElement;
    if (
      drivesList(focused) &&
      focused!.matches(':focus-visible:not(input, textarea)')
    ) {
      setKeyboard(true);
    }
    for (const type of INPUT_EVENTS) {
      ownerDocument.addEventListener(type, update, true);
    }
    return () => {
      for (const type of INPUT_EVENTS) {
        ownerDocument.removeEventListener(type, update, true);
      }
    };
  }, [list]);

  return keyboard;
}
