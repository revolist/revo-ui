import { expect, it, vi } from 'vitest';
import type { Board } from './drag';
import type { DashboardWidget } from './layout';
import { palettePreview } from './palette-preview';

type Report = DashboardWidget & { type: string };
const target: Report = {
  id: 'target',
  x: 2,
  y: 1,
  width: 3,
  height: 2,
  type: 'number',
};
const incoming: Report = {
  id: 'incoming',
  x: 0,
  y: 0,
  width: 6,
  height: 4,
  type: 'report',
};

function fixture(
  replace: NonNullable<NonNullable<Board<Report>['palette']>['replace']>,
) {
  const host = document.createElement('div');
  host.innerHTML =
    '<article data-rv-widget="target"><div data-rv-replace></div></article>';
  const zone = host.querySelector<HTMLElement>('[data-rv-replace]')!;
  vi.spyOn(zone, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(100, 100, 50, 20),
  );
  vi.spyOn(host, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(90, 90, 600, 400),
  );
  const board: Board<Report> = {
    host,
    widgets: [target],
    savedWidgets: [target],
    columns: 12,
    gap: 12,
    rowHeight: 40,
    float: false,
    stacked: () => false,
    onChange: vi.fn(),
    palette: { element: host, create: () => incoming, replace },
  };
  return { board, zone };
}

it('previews in-place replacement only in the dedicated zone', () => {
  const replacement = vi.fn((_target: Report, incoming: Report) => incoming);
  const { board, zone } = fixture(replacement);
  const drag = palettePreview(board, incoming);
  const mark = vi.fn();
  const hover = new PointerEvent('pointermove', { clientX: 120, clientY: 110 });
  const result = drag.show(hover, mark);
  expect(result).toEqual({
    widgets: [{ ...target, type: incoming.type }],
    id: target.id,
    action: 'replace',
  });
  expect(replacement).toHaveBeenCalledWith(target, incoming);
  expect(zone.hasAttribute('data-rv-hover')).toBe(true);
  expect(drag.show(hover, mark)).toBe(result);
  expect(replacement).toHaveBeenCalledOnce();
  const outsideZone = new PointerEvent('pointermove', {
    clientX: 650,
    clientY: 300,
  });
  expect(drag.show(outsideZone, mark).action).toBe('add');
  expect(zone.hasAttribute('data-rv-hover')).toBe(false);
  expect(board.onChange).not.toHaveBeenCalled();
});

it('blocks replacement with a different footprint and never falls through to add', () => {
  const { board } = fixture((_target, incoming) => ({
    ...incoming,
    minWidth: 6,
  }));
  const drag = palettePreview(board, incoming);
  const mark = vi.fn();
  const hover = new PointerEvent('pointermove', { clientX: 120, clientY: 110 });
  expect(drag.show(hover, mark)).toEqual({
    widgets: board.widgets,
    id: target.id,
    action: 'replace',
    blocker: target,
  });
  expect(mark).toHaveBeenLastCalledWith(target);
  expect(board.host.getAttribute('data-rv-preview')).toBeNull();
});
