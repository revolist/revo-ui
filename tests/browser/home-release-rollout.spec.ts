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
