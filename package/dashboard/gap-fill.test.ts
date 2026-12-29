import { automaticSize } from './geometry';
import { expect, it } from 'vitest';
import { fillGaps, keepManualSpans } from './gap-fill';
import { isDashboardLayout, type DashboardWidget } from './layout';

const layout: DashboardWidget[] = [
  { id: 'a', x: 0, y: 0, width: 3, height: 2 },
  { id: 'b', x: 3, y: 4, width: 3, height: 2 },
  { id: 'footer', x: 0, y: 6, width: 12, height: 2, locked: true },
];

it('leaves the source alone when off and fills along only the selected axes', () => {
  expect(fillGaps(layout, 'off', 12)).toBe(layout);
  expect(fillGaps(layout, 'horizontal', 12)).toEqual([
    { ...layout[0], width: 12 },
    { ...layout[1], x: 0, width: 12 },
    layout[2],
  ]);
  expect(fillGaps(layout, 'vertical', 12)).toEqual([
    { ...layout[0], height: 6 },
    { ...layout[1], y: 0, height: 6 },
    layout[2],
  ]);
  expect(fillGaps(layout, 'both', 12)).toEqual([
    { ...layout[0], width: 12, height: 4 },
    { ...layout[1], x: 0, width: 12 },
    layout[2],
  ]);
  expect(isDashboardLayout(fillGaps(layout, 'both', 12))).toBe(true);
});

it('supports explicit widget overrides with board fill both on and off', () => {
  const limited: DashboardWidget[] = [
    { ...layout[0], gapFill: 'horizontal', maxWidth: 5 },
    { ...layout[1], gapFill: 'off' },
    { ...layout[2], locked: false, noResize: true },
  ];
  for (const board of ['off', 'both'] as const) {
    expect(fillGaps(limited, board, 12)).toEqual([
      { ...limited[0], width: 5 },
      limited[1],
      limited[2],
    ]);
  }
  expect(isDashboardLayout([{ ...layout[0], gapFill: 'diagonal' }])).toBe(
    false,
  );
});

it('retains authored sizes after moves and accepts explicitly resized widgets', () => {
  const manual = [
    { ...layout[0], x: 2, maxWidth: 5 },
    { ...layout[1], x: 0, y: 2, noResize: true },
  ];
  const display = fillGaps(manual, 'horizontal', 12);
  const expanded = { ...display[0], x: 0 };
  const proposal = [expanded, display[1]];
  expect(keepManualSpans(manual, display, proposal)).toEqual([
    { ...manual[0], x: 0 },
    manual[1],
  ]);
  expect(keepManualSpans(manual, display, proposal, 'a')).toEqual(proposal);
});

it('keeps projected widgets inside their display rectangle after leading-edge expansion', () => {
  const manual = [
    { ...layout[0], x: 4, maxWidth: 5 },
    { ...layout[1], x: 7, y: 0, width: 5, locked: true },
  ];
  const display = fillGaps(manual, 'horizontal', 12);
  expect(display[0]).toMatchObject({ x: 2, width: 5 });
  const next = [{ ...display[0], x: 0 }, display[1]];
  const proposed = keepManualSpans(manual, display, next);
  expect(proposed[0]).toEqual({ ...manual[0], x: 2 });
  expect(isDashboardLayout(proposed)).toBe(true);
});

it('matches automatic heights to the tallest sized peer in the row', () => {
  const follow = {
    id: 'follow',
    x: 4,
    y: 0,
    width: 4,
    height: 2,
    [automaticSize]: { width: false, height: true },
  };
  const small = {
    id: 'small',
    x: 0,
    y: 0,
    width: 4,
    height: 2,
    gapFill: 'off' as const,
  };
  const tallest = {
    id: 'tall',
    x: 8,
    y: 0,
    width: 4,
    height: 4,
    noResize: true,
  };
  const lower = { id: 'lower', x: 0, y: 6, width: 12, height: 2 };

  const aligned = fillGaps([small, follow, tallest, lower], 'vertical', 12);
  expect(aligned.find((widget) => widget.id === 'follow')).toMatchObject({
    y: 0,
    height: 4,
  });
  const shortened = fillGaps(
    [small, follow, { ...tallest, height: 3 }, lower],
    'vertical',
    12,
  );
  expect(shortened.find((widget) => widget.id === 'follow')).toMatchObject({
    y: 0,
    height: 3,
  });
  expect(isDashboardLayout(shortened, 12)).toBe(true);
});

it('matches automatic widths to the widest sized peer in the column', () => {
  const fixed = {
    id: 'fixed',
    x: 0,
    y: 0,
    width: 7,
    height: 2,
    gapFill: 'off' as const,
  };
  const follow = {
    id: 'follow',
    x: 0,
    y: 2,
    width: 4,
    height: 2,
    [automaticSize]: { width: true, height: false },
  };
  const wide = fillGaps([fixed, follow], 'horizontal', 12);
  expect(wide.find((widget) => widget.id === 'follow')).toMatchObject({
    x: 0,
    width: 7,
  });
  const narrow = fillGaps([{ ...fixed, width: 5 }, follow], 'horizontal', 12);
  expect(narrow.find((widget) => widget.id === 'follow')).toMatchObject({
    x: 0,
    width: 5,
  });
  expect(isDashboardLayout(narrow, 12)).toBe(true);
});
