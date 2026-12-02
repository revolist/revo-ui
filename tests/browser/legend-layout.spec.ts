import { expect, test } from './gallery-test';

test('legend uses the full specimen width and wraps only when items no longer fit', async ({
  page,
}) => {
  await page.goto('/components/legend/');
  const legend = page.getByRole('list', { name: 'Calendar legend' });
  await expect(legend).toBeVisible();

  const geometry = (width: number) =>
    legend.evaluate((root, width) => {
      const parent = root.parentElement!;
      parent.style.inlineSize = `${width}px`;
      parent.style.boxSizing = 'content-box';
      parent.style.padding = '0';
      const bounds = root.getBoundingClientRect();
      const items = Array.from(
        root.querySelectorAll<HTMLElement>('[role="listitem"]'),
      );
      const boxes = items.map((item) => item.getBoundingClientRect());
      const labels = items.map((item) => {
        const label = item.querySelector<HTMLElement>('.rv-legend__label')!;
        const range = document.createRange();
        range.selectNodeContents(label);
        return range.getClientRects().length;
      });
      return {
        width: bounds.width,
        rows: new Set(boxes.map((box) => Math.round(box.y))).size,
        contained: boxes.every(
          (box) => box.left >= bounds.left - 1 && box.right <= bounds.right + 1,
        ),
        labels,
      };
    }, width);

  const wide = await geometry(420);
  expect(wide.width).toBe(420);
  expect(wide.rows).toBe(1);
  expect(wide.contained).toBe(true);
  expect(wide.labels).toEqual([1, 1, 1, 1]);

  const narrow = await geometry(180);
  expect(narrow.width).toBe(180);
  expect(narrow.rows).toBeGreaterThan(1);
  expect(narrow.contained).toBe(true);
  expect(narrow.labels).toEqual([1, 1, 1, 1]);

  // Long labels may wrap inside an item, but must not overflow the host.
  await legend
    .locator('.rv-legend__label')
    .first()
    .evaluate((label) => {
      label.textContent = 'A very long legend label with extra detail';
    });
  const long = await geometry(100);
  expect(long.contained).toBe(true);
  expect(long.labels[0]).toBeGreaterThan(1);
});
