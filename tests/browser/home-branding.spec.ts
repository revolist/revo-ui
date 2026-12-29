import { expect, test } from '@playwright/test';

for (const width of [390, 1280]) {
  test(`Revo Wink branding at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    if (width <= 1200) {
      await page.getByRole('button', { name: 'More gallery options' }).click();
    }
    const logo = page.locator('.catalog-logo');
    for (const theme of ['light', 'dark']) {
      await expect(logo).toHaveAttribute('src', '/logo-mark.svg');
      await expect(page.locator('.catalog-wordmark')).toHaveText('RevoUI');
      expect(
        await logo.evaluate(
          (image) =>
            (image as HTMLImageElement).complete &&
            (image as HTMLImageElement).naturalWidth > 0,
        ),
      ).toBe(true);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width <= 1200) {
        await page
          .getByRole('button', { name: 'More gallery options' })
          .click();
      }
      await page.screenshot({
        path: `test-results/branding-${theme}-${width}.png`,
      });
      if (width <= 1200) {
        await page
          .getByRole('button', { name: 'More gallery options' })
          .click();
      }
      await page.getByRole('button', { name: 'Theme', exact: true }).click();
    }
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
      'href',
      '/favicon.svg',
    );
    const brandAssets = {
      'logo.svg': 'wordmark.svg',
      'logo-dark.svg': 'wordmark-dark.svg',
      'logo-mark.svg': 'revo-ui.svg',
      'favicon.svg': 'revo-ui.svg',
    };
    for (const [name, asset] of Object.entries(brandAssets)) {
      const response = await page.request.get(`/${name}`);
      expect(response.ok()).toBe(true);
      const svg = await response.text();
      expect(svg).toContain('<svg');
      expect(svg).not.toMatch(/<image|data:image/);
      expect(svg).toContain('aria-label="Revo UI"');
      expect(svg).toContain('<path');
      const original = await page.request.get(`/brand/${asset}`);
      expect(svg).toEqual(await original.text());
    }
  });
}
