import { chooseOption } from './choose-option';
import { test, expect } from './gallery-test';

test.use({
  gallerySections: ['field-configurators', 'multi-selects-autocomplete'],
});

test('remove actions remove their items without opening the dropdown', async ({
  page,
}, testInfo) => {
  await page.goto(process.env.UI_REMOVE_GALLERY_URL ?? '/');
  const field = page.getByRole('button', {
    name: 'Remove sample Fields Country',
    exact: true,
  });
  const tag = page.getByRole('button', { name: 'Remove Table', exact: true });
  const multi = page.getByRole('combobox', {
    name: 'Multiple views',
    exact: true,
  });
  for (const theme of ['light', 'dark']) {
    await chooseOption(
      page.getByRole('button', { name: 'Theme', exact: true }),
      theme === 'light' ? 'Light' : 'Dark',
    );
    await page
      .getByRole('heading', { name: 'Multiple selection', exact: true })
      .hover();
    await tag.locator('..').screenshot({
      path: testInfo.outputPath(`multiple-selection-remove-${theme}.png`),
    });
  }
  await tag.click();
  await expect(tag).toHaveCount(0);
  await expect(multi).toHaveAttribute('aria-expanded', 'false');
  await field.click();
  await expect(field).toHaveCount(0);
});

test('chip remove remains a native keyboard action without opening the dropdown', async ({
  page,
}) => {
  await page.goto(process.env.UI_REMOVE_GALLERY_URL ?? '/');
  const remove = page.getByRole('button', {
    name: 'Remove Table',
    exact: true,
  });
  await remove.focus();
  await remove.press('Enter');
  await expect(remove).toHaveCount(0);
  await expect(
    page.getByRole('combobox', { name: 'Multiple views', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false');
});
