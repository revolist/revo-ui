import { expect, it, vi } from 'vitest';
import { attachDashboardLayout } from './controller';

it.each(['off', 'horizontal'] as const)(
  'saves only edited spans when content pushes a card down with fill %s',
  (gapFill) => {
    const host = document.createElement('div');
    host.innerHTML =
      '<div data-rv-widget="upper"><div data-rv-content></div><button data-rv-resize="se"></button></div><div data-rv-widget="lower"><button data-rv-resize="se"></button></div>';
    const content = host.querySelector('[data-rv-content]')!;
    vi.spyOn(content, 'getBoundingClientRect').mockReturnValue({
      height: 200,
    } as DOMRect);
    const widgets = [
      {
        id: 'upper',
        x: 0,
        y: 0,
        width: 3,
        height: 2,
        sizeToContent: true,
        maxWidth: 5,
      },
      { id: 'lower', x: 0, y: 2, width: 3, height: 2 },
    ];
    const onChange = vi.fn();
    const dispose = attachDashboardLayout(host, {
      widgets,
      gapFill,
      stackBelow: 0,
      rowHeight: 50,
      gap: 0,
      onChange,
    });
    const [upper, lower] = host.querySelectorAll('button');
    function press(button: HTMLElement, key: string) {
      button.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      );
      return onChange.mock.lastCall?.[0];
    }
    try {
      expect(lower.parentElement!.style.gridRow).toBe('5 / span 2');
      expect(press(upper, 'ArrowLeft')[0]).toMatchObject({
        height: 2,
        width: gapFill === 'off' ? 2 : 4,
      });
      expect(press(lower, 'ArrowUp')[1]).toMatchObject({ y: 2, height: 1 });
      expect(press(lower, 'ArrowDown')[1]).toMatchObject({ y: 2, height: 3 });
    } finally {
      dispose();
    }
  },
);
