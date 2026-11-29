import { expect, test } from '@playwright/test';

test('sales pipeline presents seven numbered stages and changes the summary', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const card = page.locator('#example-sales-pipeline-chevrons');
  const nav = card.getByRole('navigation', { name: 'Sales pipeline' });
  await expect(nav.locator('..')).toHaveAttribute(
    'data-chevron-style',
    'pipeline',
  );
  await expect(nav.locator('[data-part="step"]')).toHaveCount(7);
  await expect(nav.getByRole('button', { name: /Qualify/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(card.getByText('Stage 3 of 7', { exact: true })).toBeVisible();
  await expect(
    card.getByText('Confirm the budget, decision makers, and timeline.', {
      exact: true,
    }),
  ).toBeVisible();
  await card.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(nav.getByRole('button', { name: /Discovery/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(
    card.getByText('Explore the customer’s goals and requirements.', {
      exact: true,
    }),
  ).toBeVisible();
  await card.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(card.getByText('Stage 3 of 7', { exact: true })).toBeVisible();
});

test('sales pipeline keeps the selected stage visible on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Sales pipeline' });
  const current = nav.getByRole('button', { name: /Qualify/ });
  await expect(current).toHaveAttribute('aria-current', 'step');
  const bounds = await nav.boundingBox();
  const item = await current.boundingBox();
  expect(item!.x).toBeGreaterThanOrEqual(bounds!.x - 1);
  expect(item!.x + item!.width).toBeLessThanOrEqual(
    bounds!.x + bounds!.width + 1,
  );
  await current.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(nav.getByRole('button', { name: /Discovery/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
});
