import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`route icons use decorative SVGs in ${theme} theme`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('revo-ui-theme', value),
      theme,
    );
    await page.goto('/components/stepper/');
    const order = page.getByRole('navigation', {
      name: 'Order tracking stages',
    });
    await expect(
      order.locator('[data-state="current"] [data-part="indicator"] svg'),
    ).toHaveCount(1);
    const route = page.getByRole('navigation', {
      name: 'Long-distance delivery',
    });
    await expect(
      route.locator('[data-part="connector-marker"] svg'),
    ).toHaveCount(1);
    const freight = page.getByRole('navigation', {
      name: 'Freight route checkpoints',
    });
    await expect(
      freight.locator('[data-part="connector-marker"] svg'),
    ).toHaveCount(1);
    await expect(
      freight.locator('[data-state="current"] [data-part="indicator"] svg'),
    ).toHaveCount(1);
    expect(
      await page.evaluate(() => localStorage.getItem('revo-ui-theme')),
    ).toBe(theme);
  });
}

test('delivery and freight checkpoints show metadata and navigate', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  for (const [id, label, initial, previous] of [
    [
      'delivery-run-checkpoints',
      'Delivery run checkpoints',
      'Delivery',
      'Transit',
    ],
    [
      'freight-route-checkpoints',
      'Freight route checkpoints',
      'EGPSD',
      'LKCMB',
    ],
  ]) {
    const card = page.locator(`#example-${id}`);
    const nav = card.getByRole('navigation', { name: label });
    await expect(nav.locator('[data-part="step"]')).toHaveCount(5);
    await expect(nav.locator('..')).toHaveAttribute(
      'data-indicator-style',
      'outlined',
    );
    await expect(
      nav.getByRole('button', { name: new RegExp(initial) }),
    ).toHaveAttribute('aria-current', 'step');
    await expect(nav.locator('dl')).toHaveCount(5);
    await card.getByRole('button', { name: 'Previous', exact: true }).click();
    await expect(
      nav.getByRole('button', { name: new RegExp(previous) }),
    ).toHaveAttribute('aria-current', 'step');
  }
});

test('mobile route checkpoints keep the current step visible', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/stepper/');
  for (const [label, current] of [
    ['Delivery run checkpoints', 'Delivery'],
    ['Freight route checkpoints', 'EGPSD'],
  ]) {
    const nav = page.getByRole('navigation', { name: label });
    const active = nav.getByRole('button', { name: new RegExp(current) });
    await expect(active).toHaveAttribute('aria-current', 'step');
    const bounds = await nav.boundingBox();
    const activeBounds = await active.boundingBox();
    expect(activeBounds!.x).toBeGreaterThanOrEqual(bounds!.x - 1);
    expect(activeBounds!.x + activeBounds!.width).toBeLessThanOrEqual(
      bounds!.x + bounds!.width + 1,
    );
  }
});
