import { expect, test } from '@playwright/test';

test('arrow stages show distinct inline states and retain keyboard focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/components/stepper/');
  for (const name of [
    'Sales pipeline',
    'Outlined proposal',
    'Contract stages',
  ]) {
    const nav = page.getByRole('navigation', { name, exact: true });
    const items = nav.locator('[data-part="step"]');
    const first = items.first().locator('button');
    const current = items.locator('[aria-current="step"]');
    await expect(first).toHaveCSS('flex-direction', 'row');
    const marker = await current
      .locator('[data-part="indicator"]')
      .boundingBox();
    const title = await current.locator('[data-part="title"]').boundingBox();
    expect(title!.x).toBeGreaterThan(marker!.x + marker!.width);
    const [completedBg, currentBg, upcomingBg] = await Promise.all([
      first.evaluate((node) => getComputedStyle(node).backgroundColor),
      current.evaluate((node) => getComputedStyle(node).backgroundColor),
      items
        .last()
        .locator('button')
        .evaluate((node) => getComputedStyle(node).backgroundColor),
    ]);
    expect(currentBg).not.toBe(completedBg);
    expect(currentBg).not.toBe(upcomingBg);
    await current.focus();
    await page.keyboard.press('ArrowRight');
    const focused = nav.locator('button:focus');
    await expect(focused).not.toHaveAttribute('aria-current', 'step');
    await expect(focused).toHaveCSS('outline-style', 'solid');
  }
  for (const name of ['Sales pipeline', 'Proposal approval']) {
    const nav = page.getByRole('navigation', { name, exact: true });
    expect(
      await nav.evaluate((node) => node.scrollWidth - node.clientWidth),
    ).toBeLessThanOrEqual(1);
  }
  const pipeline = page.getByRole('navigation', {
    name: 'Sales pipeline',
    exact: true,
  });
  const stages = pipeline.locator('[data-part="step"]');
  await expect(stages.first().locator('[data-part="indicator"]')).toHaveText(
    '1',
  );
  await expect(stages.nth(2).locator('[data-part="indicator"]')).toHaveText(
    '3',
  );
  expect(
    await stages
      .first()
      .locator('button')
      .evaluate((node) => getComputedStyle(node).backgroundColor),
  ).toBe(
    await stages
      .last()
      .locator('button')
      .evaluate((node) => getComputedStyle(node).backgroundColor),
  );
});

test('arrow stages scroll to the active item on a narrow screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', {
    name: 'Sales pipeline',
    exact: true,
  });
  await nav.scrollIntoViewIfNeeded();
  const current = nav.locator('[aria-current="step"]');
  await expect(current).toBeInViewport();
  const first = nav.getByRole('button', { name: /Lead/ });
  await first.focus();
  await page.keyboard.press('End');
  const last = nav.getByRole('button', { name: /Approval/ });
  await expect(last).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(last).toHaveAttribute('aria-current', 'step');
  await expect(last).toBeInViewport();
});

test('arrow direction and keyboard navigation follow right-to-left layout', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', {
    name: 'Sales pipeline',
    exact: true,
  });
  await nav.locator('..').evaluate((root) => root.setAttribute('dir', 'rtl'));
  const first = nav.getByRole('button', { name: /Lead/ });
  await first.scrollIntoViewIfNeeded();
  await first.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(nav.getByRole('button', { name: /Contact/ })).toBeFocused();
  const shape = await first.evaluate(
    (button) => getComputedStyle(button).clipPath,
  );
  expect(shape).toContain('0px 50%');
});
