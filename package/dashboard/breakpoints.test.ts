import { afterEach, expect, it, vi } from 'vitest';
import { attachDashboardLayout } from './index';

const desktop = [
  { id: 'sales', x: 0, y: 0, width: 8, height: 4 },
  { id: 'orders', x: 8, y: 0, width: 4, height: 4 },
];
const tablet = [
  { ...desktop[0], width: 3 },
  { ...desktop[1], x: 3, width: 3 },
];

afterEach(() => vi.unstubAllGlobals());

it('selects layouts by container width and reports edits against the active breakpoint', async () => {
  let onResize = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        onResize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );

  let width = 1100;
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { get: () => width });
  host.innerHTML =
    '<div data-rv-widget="sales"><button data-rv-move></button></div><div data-rv-widget="orders"></div>';
  const move = host.querySelector('button')!;
  const sales = move.parentElement!;
  const onChange = vi.fn();
  const dispose = attachDashboardLayout(host, {
    widgets: desktop,
    breakpoints: [
      {
        id: 'tablet',
        maxWidth: 960,
        mode: 'grid',
        columns: 6,
        widgets: tablet,
      },
      { id: 'phone', maxWidth: 560, mode: 'stack' },
    ],
    onChange,
  });

  function resize(value: number) {
    width = value;
    onResize();
  }
  function press(key: string) {
    move.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  }
  try {
    expect(sales.style.gridColumn).toBe('1 / span 8');
    resize(800);
    await vi.waitFor(() => expect(sales.style.gridColumn).toBe('1 / span 3'));
    press('ArrowRight');
    expect(onChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: 'sales', x: 3, width: 3 }),
      ]),
      'sales',
      'move',
      'tablet',
    );
    resize(390);
    await vi.waitFor(() =>
      expect(host.hasAttribute('data-rv-stacked')).toBe(true),
    );
    expect(sales.style.gridColumn).toBe('1 / -1');
    press('ArrowDown');
    expect(onChange).toHaveBeenLastCalledWith(
      expect.any(Array),
      'sales',
      'move',
      'phone',
    );
    resize(960);
    await vi.waitFor(() => expect(sales.style.gridColumn).toBe('1 / span 8'));
    expect(desktop[0].x).toBe(0);
  } finally {
    dispose();
  }
  expect(host.hasAttribute('data-rv-stacked')).toBe(false);
  expect(sales.style.gridColumn).toBe('');
});

it('rejects invalid overrides before attaching the board', () => {
  const host = document.createElement('div');
  const onChange = vi.fn();
  const valid = { id: 'tablet', maxWidth: 960 };
  for (const breakpoints of [
    [valid, { ...valid, id: 'duplicate-width' }],
    [{ ...valid, columns: 6 }],
    [{ ...valid, widgets: [{ ...desktop[0], id: 'unknown' }, desktop[1]] }],
    [{ ...valid, gap: -1 }],
  ]) {
    expect(() =>
      attachDashboardLayout(host, { widgets: desktop, breakpoints, onChange }),
    ).toThrow('Invalid dashboard breakpoint');
    expect(host.classList.contains('rv-dashboard')).toBe(false);
  }
});
