import { afterEach, expect, it, vi } from 'vitest';
import { attachRovingFocus } from './roving-focus';

afterEach(() => {
  document.body.replaceChildren();
});

it('limits tab stop writes to the elements whose tab stop changes', () => {
  const toolbar = document.body.appendChild(document.createElement('div'));
  const buttons = Array.from({ length: 10 }, () =>
    toolbar.appendChild(document.createElement('button')),
  );
  const navigation = attachRovingFocus(toolbar, { items: () => buttons });
  try {
    buttons[0].focus();
    const observer = new MutationObserver(vi.fn());
    observer.observe(toolbar, {
      subtree: true,
      attributes: true,
      attributeFilter: ['tabindex'],
    });
    try {
      buttons[0].dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(document.activeElement).toBe(buttons[1]);
      expect(observer.takeRecords().map(({ target }) => target)).toEqual([
        buttons[0],
        buttons[1],
      ]);
    } finally {
      observer.disconnect();
    }
  } finally {
    navigation.destroy();
  }
});
