import { expect, it } from 'vitest';
import { resolveWidgetLayout } from './default-layout';
import { isDashboardLayout } from './layout';

it('reserves explicit positions before placing the remaining cards in reading order', () => {
  const widgets = [
    { id: 'first', title: 'First' },
    { id: 'reserved', x: 0, y: 0 },
    { id: 'next' },
    { id: 'last' },
  ];
  const layout = resolveWidgetLayout(widgets, 12);
  expect(layout).toEqual([
    { id: 'first', title: 'First', x: 4, y: 0, width: 4, height: 2 },
    { id: 'reserved', x: 0, y: 0, width: 4, height: 2 },
    { id: 'next', x: 8, y: 0, width: 4, height: 2 },
    { id: 'last', x: 0, y: 2, width: 4, height: 2 },
  ]);
  expect(widgets[0]).toEqual({ id: 'first', title: 'First' });
});

it('honors row and column anchors and applies the size limits to defaults', () => {
  const layout = resolveWidgetLayout(
    [
      { id: 'auto', minHeight: 3 },
      { id: 'column', x: 5, maxHeight: 1 },
      { id: 'row', y: 3, width: 2 },
    ],
    6,
  );
  expect(layout).toMatchObject([
    { x: 0, y: 0, width: 4, height: 3 },
    { x: 5, y: 0, width: 1, height: 1 },
    { x: 0, y: 3, width: 2, height: 2 },
  ]);
  expect(isDashboardLayout(layout, 6)).toBe(true);
  expect(resolveWidgetLayout([{ id: 'single' }], 2)[0].width).toBe(2);
  expect(() => resolveWidgetLayout([{ id: 'bad', x: 5, width: 2 }], 6)).toThrow(
    RangeError,
  );
});
