import { test, expect } from '@playwright/test';

test('opens the shared API reference and copies an expanded example', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/components/dashboard/');
  const reference = page.getByRole('navigation', {
    name: 'Dashboard API pages',
  });
  await reference.getByRole('link', { name: /Dashboard.*View API/ }).click();
  await expect(page).toHaveURL(/\/api\/dashboard\//);
  await expect(
    page.getByRole('heading', { name: 'Dashboard API' }),
  ).toBeVisible();
  for (const table of [
    'Dashboard options',
    'Dashboard widget fields',
    'Dashboard callbacks',
    'Dashboard functions',
  ]) {
    await expect(page.getByRole('table', { name: table })).toBeVisible();
  }

  const code = page.getByLabel('Native grid setup usage');
  await expect(code).toBeHidden();
  const panel = page
    .locator('details.component-api-disclosure')
    .filter({ hasText: 'Attach the layout · TypeScript' });
  const summary = panel.locator('summary');
  await summary.press('Enter');
  await expect(code).toContainText('attachDashboardLayout');
  await panel.getByRole('button', { name: 'Copy code' }).click();
  await expect(panel.getByRole('button', { name: 'Copied' })).toBeVisible();
  const contents = await code.textContent();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    contents,
  );
  await summary.click();
  await expect(code).toBeHidden();

  const preactExample = page
    .locator('details.component-api-disclosure')
    .filter({ hasText: 'Custom widget content and controls · Preact' });
  await preactExample.locator('summary').click();
  const preactCode = page.getByLabel('Widget grid with sample widgets usage');
  await expect(preactCode).toContainText('const sampleWidgets');
  await expect(preactCode).toContainText('function OrderCard');
});

test('navigates dashboard examples from their own sidebar section', async ({
  page,
}) => {
  await page.goto('/components/dashboard/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  await expect(
    nav.getByRole('button', { name: 'Dashboard', exact: true }),
  ).toHaveAttribute('aria-expanded', 'true');
  for (const name of [
    'Resize and fill gaps',
    'Customize widget cards',
    'Widget grid',
  ]) {
    const link = nav.getByRole('link', { name, exact: true });
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'location');
    const example = name.toLowerCase().replaceAll(' ', '-');
    const route = name === 'Widget grid' ? 'dashboard' : example;
    await expect(page).toHaveURL('/components/' + route + '/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await expect(page.locator('.catalog-example')).toHaveCount(1);
    await expect(page.locator('#example-' + example)).toBeVisible();
  }
  await page.goBack();
  await expect(page).toHaveURL('/components/customize-widget-cards/');
  await page.reload();
  await expect(page.locator('#example-customize-widget-cards')).toBeVisible();
});
