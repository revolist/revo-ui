import { expect, test } from '@playwright/test';

for (const width of [390, 1280]) {
  test(`home rollout filters and updates stages at ${width}px`, async ({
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
    await expect(
      timeline.getByRole('button', { name: /Webhook verification, Paused/ }),
    ).toBeVisible();
    await timeline
      .getByRole('button', { name: /Webhook verification, Paused/ })
      .click();
    await expect(
      rollout.getByText('Waiting for reconciliation checks.'),
    ).toBeVisible();
    await rollout.getByRole('button', { name: 'Resume rollout' }).click();
    await expect(
      timeline.getByRole('button', { name: /Webhook verification, Active/ }),
    ).toBeVisible();
    await expect(rollout.getByText('Rollout resumed.')).toBeVisible();
    await rollout
      .getByRole('combobox', { name: 'Filter rollout stages' })
      .click();
    await page.getByRole('option', { name: 'Paused', exact: true }).click();
    await expect(
      timeline.getByRole('button', { name: /Provider switch, Paused/ }),
    ).toBeVisible();
    await expect(
      timeline.getByRole('button', { name: /Webhook verification/ }),
    ).toHaveCount(0);
    await rollout.getByRole('button', { name: 'Reset' }).click();
    await expect(
      timeline.getByRole('button', { name: /Webhook verification, Paused/ }),
    ).toBeVisible();
    if (width === 1280) {
      await page.getByRole('button', { name: 'Theme', exact: true }).click();
      await expect(
        timeline.getByRole('button', { name: /Webhook verification, Paused/ }),
      ).toBeVisible();
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
