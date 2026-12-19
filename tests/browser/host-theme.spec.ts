import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('http://127.0.0.1:4180/tests/browser/fixtures/host-theme/');
});

test('host selector updates controls and an open detached dropdown', async ({
  page,
}) => {
  const control = page.getByLabel('Workspace', { exact: true });
  const workspace = page.locator('#workspace');
  await expect(control).toHaveCSS('color-scheme', 'light');

  await page.getByRole('combobox', { name: 'Workspace options' }).click();
  const list = page.getByRole('listbox');
  const popup = page.locator('body > .revo-dropdown-menu');
  await expect(list).toBeVisible();
  await expect(popup).toHaveCount(1);
  const background = await popup.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );

  await workspace.evaluate((el) => el.setAttribute('data-theme', 'dark'));
  await expect(control).toHaveCSS('color-scheme', 'dark');
  await expect(popup).not.toHaveCSS('background-color', background);
  await expect(page.getByLabel('Explicit light')).toHaveCSS(
    'color-scheme',
    'light',
  );
  await expect(page.getByLabel('Outside')).toHaveCSS('color-scheme', 'light');
  await expect(list).toBeVisible();

  await workspace.evaluate((el) => el.removeAttribute('data-theme'));
  await expect(control).toHaveCSS('color-scheme', 'light');
  await expect(popup).toHaveCSS('background-color', background);
});

test('a dark grid in a light workspace keeps its editor and detached dropdown dark', async ({
  page,
}) => {
  const grid = page.locator('#grid');
  const editor = page.getByLabel('Grid editor');
  const outside = page.getByLabel('Outside');
  const workspace = page.getByLabel('Workspace', { exact: true });
  await expect(editor).toHaveCSS('color-scheme', 'dark');
  await expect(workspace).toHaveCSS('color-scheme', 'light');
  await expect(outside).toHaveCSS('color-scheme', 'light');

  await page.getByRole('combobox', { name: 'Grid options' }).click();
  const popup = page.locator('body > .revo-dropdown-menu');
  await expect(page.getByRole('listbox')).toBeVisible();
  await expect(popup).toHaveAttribute('data-rv-color-scheme', 'dark');
  await grid.evaluate((el) => el.setAttribute('data-rg-theme-scheme', 'light'));
  await expect(editor).toHaveCSS('color-scheme', 'light');
  await expect(popup).toHaveAttribute('data-rv-color-scheme', 'light');
  await expect(outside).toHaveCSS('color-scheme', 'light');
});
