import { useLayoutEffect, useState } from 'preact/hooks';

const INPUT_EVENTS = ['keydown', 'keyup', 'pointermove', 'pointerdown'];

/**
 * Whether the keyboard moves a list's highlight. The highlighted row then needs
 * a focus ring: its background alone is too faint to show focus (WCAG 1.4.11).
 * A ring that followed the pointer would only be noise.
 */
export function useKeyboardHighlight(element: HTMLElement | null): boolean {
  const [keyboard, setKeyboard] = useState(false);

  useLayoutEffect(() => {
    if (!element) {
      setKeyboard(false);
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
    const keyboardFocus = (focused: Element | null) =>
      drivesList(focused) &&
      focused!.matches(':focus-visible:not(input, textarea)');
    if (keyboardFocus(ownerDocument.activeElement)) {
      setKeyboard(true);
    }
    // A popup may focus its list a frame after it opens from the keyboard.
    // Chrome also calls focus that a click moves by script :focus-visible,
    // so focus that arrives while a pointer is down does not count.
    let pointerDown = false;
    const press = (event: Event) => {
      pointerDown = event.type === 'pointerdown';
    };
    const focusIn = (event: Event) => {
      if (!pointerDown && keyboardFocus(event.target as Element)) {
        setKeyboard(true);
      }
    };
    const listeners: [string, (event: Event) => void][] = [
      ...INPUT_EVENTS.map((type) => [type, update] as [string, typeof update]),
      ['pointerdown', press],
      ['pointerup', press],
      ['pointercancel', press],
      ['focusin', focusIn],
    ];
    for (const [type, listener] of listeners) {
      ownerDocument.addEventListener(type, listener, true);
    }
    return () => {
      for (const [type, listener] of listeners) {
        ownerDocument.removeEventListener(type, listener, true);
      }
    };
  }, [element]);

  return keyboard;
}
