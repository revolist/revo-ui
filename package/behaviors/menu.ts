import { attachRovingFocus } from './roving-focus';
import { acceptsEscape, consumeEscape } from '../core/dismissal-layer';

/** Menu navigation with native button activation and optional Escape handling. */
export function attachMenuKeyboard(
  menu: HTMLElement,
  onClose: () => void = () => {},
  options: { closeOnEscape?: boolean } = {},
) {
  const navigation = attachRovingFocus(menu, {
    items: () =>
      Array.from(
        menu.querySelectorAll<HTMLElement>(
          '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
        ),
      ).filter((item) => item.closest('[role="menu"]') === menu),
    manageTabIndex: false,
  });
  const escape = (event: KeyboardEvent) => {
    if (options.closeOnEscape === false || !acceptsEscape(event)) {
      return;
    }
    const menuOwner = event
      .composedPath()
      .find((node) => (node as Element).matches?.('[role="menu"]'));
    if (menuOwner !== menu) {
      return;
    }
    consumeEscape(event);
    onClose();
  };
  menu.addEventListener('keydown', escape);
  return () => {
    navigation.destroy();
    menu.removeEventListener('keydown', escape);
  };
}
