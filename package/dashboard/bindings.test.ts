import { expect, it, vi } from 'vitest';
import { createWidgetGrid, type WidgetGridItem } from './bindings';

type Report = WidgetGridItem & { key: string };

it.each([
  { maxWidth: 2, maxHeight: 1 },
  { maxWidth: 4, maxHeight: 2 },
])(
  'round-trips the validated replacement slot with automatic dimensions (%j)',
  (limits) => {
    const host = document.createElement('div');
    const palette = document.createElement('div');
    palette.innerHTML = '<button data-rv-add="report">Report</button>';
    document.body.append(host, palette);
    const grid = createWidgetGrid<Report>((item) => item.key);
    const layout: Report[] = [
      { key: 'target', x: 0, y: 0, ...limits },
      { key: 'neighbor', x: 6, y: 3, width: 4, height: 2 },
    ];
    for (const item of layout) {
      const card = document.createElement('article');
      card.dataset.rvWidget = grid.bindings(item).root['data-rv-widget'];
      card.innerHTML = '<div data-rv-replace></div>';
      host.append(card);
    }
    const zone = host.querySelector<HTMLElement>('[data-rv-replace]')!;
    vi.spyOn(zone, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100, 100, 50, 20),
    );
    vi.spyOn(host, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(90, 90, 600, 400),
    );
    const onLayoutChange = vi.fn();
    const options = {
      stackBelow: 0,
      palette: {
        element: palette,
        create: () => ({ key: 'incoming', width: 8, height: 4 }),
        replace: (target: Report, incoming: Report) => ({
          ...incoming,
          key: target.key,
        }),
      },
    };
    let dispose = grid.attach(host, { layout, options, onLayoutChange });
    try {
      const pointer = (type: string, clientX: number, clientY: number) =>
        new PointerEvent(type, {
          bubbles: true,
          isPrimary: true,
          pointerId: 1,
          clientX,
          clientY,
        });
      palette.firstElementChild!.dispatchEvent(pointer('pointerdown', 20, 20));
      document.dispatchEvent(pointer('pointermove', 120, 110));
      expect(host.dataset.rvPreview).toBe('replace');
      document.dispatchEvent(pointer('pointerup', 120, 110));
      expect(onLayoutChange).toHaveBeenCalledOnce();
      const [next, change] = onLayoutChange.mock.calls[0];
      expect(change.action).toBe('replace');
      expect(next.find((item: Report) => item.key === 'neighbor')).toEqual(
        layout[1],
      );
      dispose();
      dispose = grid.attach(host, { layout: next, options, onLayoutChange });
      expect((host.firstElementChild as HTMLElement).style.gridColumn).toBe(
        `1 / span ${limits.maxWidth}`,
      );
      expect((host.firstElementChild as HTMLElement).style.gridRow).toBe(
        `1 / span ${limits.maxHeight}`,
      );
      expect(change.item).toMatchObject({
        key: 'target',
        x: 0,
        y: 0,
        width: limits.maxWidth,
        height: limits.maxHeight,
      });
    } finally {
      dispose();
      host.remove();
      palette.remove();
      vi.restoreAllMocks();
    }
  },
);
