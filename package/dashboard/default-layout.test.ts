import { expect, it } from 'vitest';
import { resolveWidgetLayout } from './default-layout';
import { automaticSize } from './geometry';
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

it('reserves a smaller automatic span beside an explicitly sized peer', () => {
  const layout = resolveWidgetLayout(
    [
      { id: 'short', x: 0, y: 0, width: 4, height: 1 },
      {
        id: 'auto',
        x: 4,
        y: 0,
        width: 4,
        gapFill: 'vertical' as const,
        [automaticSize]: { width: false, height: true },
      },
      { id: 'next', x: 4, y: 1, width: 4, height: 2 },
    ],
    8,
  );
  expect(layout[1]).toMatchObject({ height: 1, x: 4, y: 0 });
  expect(isDashboardLayout(layout, 8)).toBe(true);
});

it('reserves neighboring anchors independently of order when clearing a span', () => {
  const cards = [
    { id: 'one', x: 0, y: 0, height: 2, minWidth: 3 },
    { id: 'two', x: 3, y: 0, width: 4, minWidth: 3 },
  ];
  for (const input of [cards, [...cards].reverse()]) {
    const layout = resolveWidgetLayout(input, 12);
    expect(layout.find((w) => w.id === 'one')?.width).toBe(3);
    expect(isDashboardLayout(layout)).toBe(true);
  }
  expect(
    resolveWidgetLayout(
      [
        { id: 'a', x: 0, y: 0 },
        { id: 'b', x: 0, y: 1 },
      ],
      12,
    )[0].height,
  ).toBe(1);
});

it('shares a requested row within limits and rejects impossible constraints', () => {
  const items = ['a', 'b', 'c', 'd'].map((id) => ({ id, y: 0 }));
  expect(resolveWidgetLayout(items, 12).map((w) => w.width)).toEqual([
    3, 3, 3, 3,
  ]);
  expect(
    resolveWidgetLayout(
      [{ ...items[0], maxWidth: 1 }, ...items.slice(1)],
      12,
    ).map((w) => w.width),
  ).toEqual([1, 4, 4, 3]);
  expect(() => resolveWidgetLayout(items, 3)).toThrow(RangeError);
});

it('shares only open columns with automatic widgets below a spanning card', () => {
  const tall = { id: 'tall', x: 0, y: 0, width: 8, height: 4 };
  const auto = { id: 'next', y: 2, height: 2 };
  expect(resolveWidgetLayout([auto, tall], 12)[0]).toMatchObject({
    x: 8,
    width: 4,
  });
  const split = resolveWidgetLayout([tall, auto, { ...auto, id: 'third' }], 12);
  expect(split.map((w) => w.width)).toEqual([8, 2, 2]);
  expect(isDashboardLayout(split)).toBe(true);
  expect(
    resolveWidgetLayout([{ ...tall, x: 3, width: 4 }, auto], 12)[1],
  ).toMatchObject({ x: 7, width: 5 });
  expect(() =>
    resolveWidgetLayout([tall, { ...auto, minWidth: 5 }], 12),
  ).toThrow(RangeError);
});
