import { expect, it } from 'vitest';
import { firstFreePosition, intersects, type WidgetRect } from './geometry';

function referenceSearch(
  widgets: WidgetRect[],
  slot: { x?: number; y?: number; width: number; height: number },
  columns: number,
) {
  const bottom = Math.max(
    ...widgets.map((widget) => widget.y + widget.height),
    0,
  );
  for (let y = slot.y ?? 0; y <= (slot.y ?? bottom); y++) {
    for (let x = slot.x ?? 0; x <= (slot.x ?? columns - slot.width); x++) {
      const proposed = { ...slot, x, y };
      if (!widgets.some((widget) => intersects(widget, proposed))) {
        return { x, y };
      }
    }
  }
}

it('matches a cell-by-cell search on irregular board shapes and constrained slots', () => {
  let seed = 41;
  function uniform(range: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 8) % range;
  }
  for (let sample = 0; sample < 500; sample++) {
    const widgets = Array.from({ length: uniform(20) }, () => ({
      x: uniform(12),
      y: uniform(18),
      width: 1 + uniform(6),
      height: 1 + uniform(5),
    }));
    const slot = {
      x: uniform(2) ? undefined : uniform(8),
      y: uniform(2) ? undefined : uniform(18),
      width: 1 + uniform(4),
      height: 1 + uniform(5),
    };
    expect(firstFreePosition(widgets, slot, 12)).toEqual(
      referenceSearch(widgets, slot, 12),
    );
  }
});

it('jumps to the end of tall rectangles and preserves large sparse coordinates', () => {
  const occupied = [{ x: 0, y: 0, width: 5000000, height: 10000000 }];
  expect(firstFreePosition(occupied, { width: 1, height: 1 }, 5000001)).toEqual(
    { x: 5000000, y: 0 },
  );
  expect(firstFreePosition(occupied, { width: 1, height: 1 }, 5000000)).toEqual(
    { x: 0, y: 10000000 },
  );
});
