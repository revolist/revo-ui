import { test, expect } from './gallery-test';

test('global search ranks controls, supports typos and opens results with the keyboard', async ({
  page,
}) => {
  await page.goto('/');
  const launcher = page.getByRole('button', { name: 'Search the site' });
  await expect(launcher).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(launcher).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  await expect(launcher).toHaveCSS('height', '38px');
  await expect(
    launcher.locator('.global-search-icon'),
  ).toHaveCSS('fill', 'none');
  await expect(
    launcher.locator('.global-search-shortcut'),
  ).toContainText(/^(⌘|Ctrl) K$/);
  await launcher.focus();
  await launcher.press('Enter');
  const search = page.getByRole('combobox', {
    name: 'Search controls, examples, and guides',
  });
  await expect(search).toBeFocused();
  const status = page.getByRole('status').filter({ hasText: 'results' });
  await expect(status.locator('..')).toHaveClass(/rv-dialog__footer/);
  await expect(status.locator('..')).toHaveCSS('border-top-style', 'solid');
  await expect(status.locator('..')).toHaveCSS('margin-inline-start', '0px');
  await expect(search).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const focusSpace = await search.evaluate((input) => {
    const field = input.getBoundingClientRect();
    const body = input.closest('.rv-dialog__body')!.getBoundingClientRect();
    return {
      left: field.left - body.left,
      right: body.right - field.right,
      top: field.top - body.top,
    };
  });
  expect(
    Math.min(focusSpace.left, focusSpace.right, focusSpace.top),
  ).toBeGreaterThanOrEqual(4);
  await search.press('Escape');
  await expect(launcher).toBeFocused();
  await launcher.click();
  await expect(search).toBeFocused();
  await search.fill('toas');
  await expect(
    page.getByRole('option', { name: /Toaster/ }).first(),
  ).toBeVisible();
  await search.fill('mini calender');
  await expect(
    page.getByRole('option', { name: /Mini calendar/i }).first(),
  ).toBeVisible();
  await search.fill('Toaster');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/api\/toaster\/$/);
});

test('global search opens from documentation with the keyboard and restores focus', async ({
  page,
}) => {
  await page.goto('/frameworks/');
  const origin = page.getByRole('link', { name: 'API', exact: true }).first();
  await origin.focus();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox', {
    name: 'Search controls, examples, and guides',
  });
  await expect(search).toBeFocused();
  await search.fill('tree shaking');
  await expect(page.getByRole('option', { name: /Bundle size/ })).toBeVisible();
  await search.press('Escape');
  await expect(search).toBeHidden();
  await expect(origin).toBeFocused();
});

for (const shortcut of ['Meta+k', 'Control+k']) {
  test(`global search opens and closes with ${shortcut}`, async ({ page }) => {
    await page.goto('/');
    const launcher = page.getByRole('button', { name: 'Search the site' });
    const search = page.getByRole('combobox', {
      name: 'Search controls, examples, and guides',
    });
    await launcher.focus();
    await page.keyboard.press(shortcut);
    await expect(search).toBeFocused();
    await page.keyboard.press(shortcut);
    await expect(search).toBeHidden();
    await expect(launcher).toBeFocused();
  });
}

test.describe('compact global search', () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const width of [320, 390, 760, 820]) {
    test(`search stays icon-only and opens by touch at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.route('https://registry.npmjs.org/**', (route) =>
        route.fulfill({ json: { version: '4.4.1' } }),
      );
      await page.goto('/');
      const trigger = page.getByRole('button', { name: 'Search the site' });
      await expect(page.locator('.catalog-version').first()).toBeVisible();
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveCSS('width', '44px');
      await expect(trigger).toHaveCSS('height', '44px');
      await expect(trigger.locator('.global-search-label')).toBeHidden();
      await expect(trigger.locator('.global-search-shortcut')).toBeHidden();
      const icon = trigger.locator('.global-search-icon');
      const bounds = (await trigger.boundingBox())!;
      const glyph = (await icon.boundingBox())!;
      expect(Math.abs(bounds.x + bounds.width / 2 - glyph.x - glyph.width / 2))
        .toBeLessThanOrEqual(1);
      expect(Math.abs(bounds.y + bounds.height / 2 - glyph.y - glyph.height / 2))
        .toBeLessThanOrEqual(1);
      const settings = (await page.getByRole('button', {
        name: 'More gallery options',
      }).boundingBox())!;
      const brand = (await page.locator('.catalog-title').boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(brand.x + brand.width);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(settings.x);
      await trigger.tap();
      const search = page.getByRole('combobox', {
        name: 'Search controls, examples, and guides',
      });
      await expect(search).toBeFocused();
      await search.fill('mini calender');
      await expect(
        page.getByRole('option', { name: /Mini calendar/i }).first(),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Close search' }).tap();
      await expect(trigger).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
    });
  }
});

test('homepage introduces supported frameworks only once in the hero', async ({
  page,
}) => {
  await page.goto('/');
  const intro = page.locator('.home-hero-intro');
  await expect(intro.locator(':scope > p')).toHaveText(
    'Charts, AI chat, PDF viewing, editable timelines, and date controls.',
  );
  const frameworks = intro.getByRole('navigation', { name: 'Supported frameworks' });
  await expect(frameworks.getByRole('link')).toHaveText([
    'React', 'Vue', 'Angular', 'Svelte', 'Preact', 'Vanilla TypeScript',
  ]);
});
