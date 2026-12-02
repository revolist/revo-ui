import { expect, test } from '@playwright/test';

for (const width of [390, 1280]) {
  test(`home rollout shows stage details and filters at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const rollout = page.getByRole('article', {
      name: 'A clearer view of every release.',
    });
    const timeline = rollout.getByRole('group', {
      name: 'Release rollout by service',
    });
    await timeline
      .getByRole('button', { name: /Webhook verification, Paused/ })
      .click();
    await expect(
      page.getByText('Waiting for reconciliation checks.'),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await rollout
      .getByRole('combobox', { name: 'Filter rollout stages' })
      .click();
    await page.getByRole('option', { name: 'Paused', exact: true }).click();
    await expect(
      timeline.getByRole('button', { name: /Provider switch, Paused/ }),
    ).toBeVisible();
    await expect(
      timeline.getByRole('button', { name: /Gradual rollout/ }),
    ).toHaveCount(0);
    await expect(
      rollout.getByRole('button', {
        name: /Reset|Pause rollout|Resume rollout/,
      }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

for (const width of [320, 390]) {
  test(`home rollout legend keeps labels intact at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const legend = page.getByRole('list', { name: 'Rollout status' });
    await expect(legend).toBeVisible();
    const items = legend.getByRole('listitem');
    await expect(items).toHaveText(['Active', 'Completed', 'Paused']);

    const geometry = await legend.evaluate((root) => {
      const bounds = root.getBoundingClientRect();
      const items = Array.from(
        root.querySelectorAll<HTMLElement>('.rv-legend__item'),
      );
      return items.map((item) => {
        const label = item.querySelector<HTMLElement>('.rv-legend__label')!;
        const range = document.createRange();
        range.selectNodeContents(label);
        const box = item.getBoundingClientRect();
        return {
          lines: range.getClientRects().length,
          markerWidth: item.querySelector('i')!.getBoundingClientRect().width,
          top: Math.round(box.top),
          contained:
            box.left >= bounds.left - 1 && box.right <= bounds.right + 1,
        };
      });
    });

    expect(geometry.map(({ lines }) => lines)).toEqual([1, 1, 1]);
    expect(geometry.map(({ markerWidth }) => markerWidth)).toEqual([
      22, 22, 22,
    ]);
    expect(geometry.every(({ contained }) => contained)).toBe(true);
    if (width === 390) {
      expect(new Set(geometry.map(({ top }) => top)).size).toBe(1);
    }
  });
}
