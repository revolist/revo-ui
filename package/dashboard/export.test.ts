import { expect, it, vi } from 'vitest';
import { exportDashboard, type DashboardCapture } from './export';

function visibleGrid() {
  const grid = document.createElement('section');
  vi.spyOn(grid, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 320, 400),
  );
  return grid;
}

it('excludes restricted and interactive elements before loading captured resources', async () => {
  const grid = visibleGrid();
  grid.innerHTML =
    '<div>Numbers</div><article data-rv-export="false">Restricted content</article><button>Resize</button>';
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 200;
  vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,AAAA');
  const capture = vi.fn<DashboardCapture>(async () => canvas);
  const write = vi.fn(async () => new Blob(['output']));
  await exportDashboard(
    grid,
    {
      capture,
      title: 'Reports',
      pageAspect: 1,
      exclude: ['button'],
    },
    write,
  );
  const { filter } = capture.mock.calls[0][1];
  expect(
    Array.from(grid.children, (node) => filter(node as HTMLElement)),
  ).toEqual([true, false, false]);
  expect(write).toHaveBeenCalledWith(
    [{ image: 'data:image/png;base64,AAAA', aspect: 200 / 320 }],
    'Reports',
  );
});

it('rejects capture of a restricted widget or child before invoking an adapter', async () => {
  const wrapper = document.createElement('article');
  wrapper.setAttribute('data-rv-export', 'false');
  const chart = visibleGrid();
  wrapper.append(chart);
  const capture = vi.fn(async () => document.createElement('canvas'));
  const write = vi.fn(async () => new Blob());
  await expect(
    exportDashboard(chart, { capture, title: 'Reports', pageAspect: 1 }, write),
  ).rejects.toThrow('excluded');
  expect(capture).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});
