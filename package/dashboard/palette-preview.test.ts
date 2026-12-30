import { afterEach, expect, it, vi } from 'vitest';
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

const mounted: HTMLElement[] = [];
afterEach(() => {
  mounted.forEach((host) => host.remove());
  mounted.length = 0;
  vi.restoreAllMocks();
});

function fixture(
  replace: NonNullable<NonNullable<Board<Report>['palette']>['replace']>,
) {
  const host = document.createElement('div');
  host.innerHTML =
    '<article data-rv-widget="target"><div data-rv-replace></div></article>';
  document.body.append(host);
  mounted.push(host);
  const zone = host.querySelector<HTMLElement>('[data-rv-replace]')!;
  const bounds = vi
    .spyOn(zone, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(100, 100, 50, 20));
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
  return { board, zone, bounds };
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

const initialPointer = new PointerEvent('pointermove', {
  clientX: 650,
  clientY: 300,
});
const savedPointer = new PointerEvent('pointermove', {
  clientX: 120,
  clientY: 110,
});

it('retains the original hit area after an insertion preview moves its target', () => {
  const { board, bounds, zone } = fixture((_target, incoming) => incoming);
  const drag = palettePreview(board, incoming);
  const mark = vi.fn();
  expect(drag.show(initialPointer, mark).action).toBe('add');
  bounds.mockReturnValue(new DOMRect(100, 160, 50, 20));
  expect(drag.show(savedPointer, mark)).toMatchObject({
    action: 'replace',
    id: target.id,
  });
  expect(zone.hasAttribute('data-rv-hover')).toBe(true);
});

it.each(['disconnect', 'move out of the grid', 'hide', 'collapse'] as const)(
  'ignores the original hit area when the zone is no longer available (%s)',
  (change) => {
    const replacement = vi.fn((_target: Report, incoming: Report) => incoming);
    const { board, zone, bounds } = fixture(replacement);
    const drag = palettePreview(board, incoming);
    const mark = vi.fn();
    drag.show(initialPointer, mark);
    if (change === 'disconnect') {
      zone.remove();
    } else if (change === 'move out of the grid') {
      document.body.append(zone);
      mounted.push(zone);
    } else {
      bounds.mockReturnValue(new DOMRect(100, 100, 0, 0));
    }
    expect(drag.show(savedPointer, mark).action).toBe('add');
    expect(replacement).not.toHaveBeenCalled();
  },
);

it('prefers the visible replacement zone when a different widget occupies the original hit area', () => {
  const { board, bounds } = fixture((_target, incoming) => incoming);
  const visible = { ...target, id: 'visible', x: 8 };
  board.widgets = [target, visible];
  board.savedWidgets = [target, visible];
  const wrapper = document.createElement('article');
  wrapper.dataset.rvWidget = visible.id;
  wrapper.innerHTML = '<div data-rv-replace></div>';
  board.host.append(wrapper);
  const visibleBounds = vi
    .spyOn(wrapper.firstElementChild!, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(400, 180, 50, 20));
  const drag = palettePreview(board, incoming);
  const mark = vi.fn();
  drag.show(initialPointer, mark);
  bounds.mockReturnValue(new DOMRect(380, 100, 50, 20));
  visibleBounds.mockReturnValue(new DOMRect(100, 100, 50, 20));
  expect(drag.show(savedPointer, mark)).toMatchObject({
    action: 'replace',
    id: visible.id,
  });
});
