import { expect, test } from '@playwright/test';

test('metric panel composes tiles and reflows without overflow', async ({
  page,
}, info) => {
  await page.goto(
    'http://127.0.0.1:4180/tests/browser/fixtures/metric-panel/index.html',
  );
  const panel = page.getByRole('group', { name: 'Campaign performance' });
  await expect(panel.locator('.rv-metric-tile')).toHaveCount(6);
  await expect(
    panel.locator('.rv-metric-tile__detail.is-negative'),
  ).toHaveCount(2);
  await expect(
    page.getByRole('group', { name: 'Composed' }).locator('dt'),
  ).toHaveText('Revenue');
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const geometry = await panel.evaluate((element) => {
      const tiles = [...element.querySelectorAll('.rv-metric-tile')].map(
        (tile) => tile.getBoundingClientRect(),
      );
      return {
        overflow: element.scrollWidth - element.clientWidth,
        firstRow: tiles.filter((tile) => tile.top === tiles[0].top).length,
      };
    });
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    expect(geometry.firstRow).toBe(width === 1280 ? 6 : 2);
    await panel.screenshot({
      path: info.outputPath(`metric-panel-${width}.png`),
    });
  }
});

test('variant content remains consistent', async ({ page }) => {
  await page.goto(
    'http://127.0.0.1:4180/tests/browser/fixtures/metric-panel/index.html',
  );
  const variants = page.getByRole('group', { name: 'Variants' });
  await expect(variants.locator('.rv-metric-tile__extra')).toHaveText([
    'Visual extra',
    'Summary extra',
  ]);
  await expect(variants.locator('.summary-preset')).toHaveCount(1);
});
