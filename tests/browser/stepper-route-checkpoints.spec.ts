import { expect, test } from '@playwright/test';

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
