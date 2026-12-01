import { test, expect } from './gallery-test';

test.use({ gallerySections: ['tabs-and-lists'] });

test('selection list supports keyboard navigation', async ({ page }) => {
  await page.goto('/#components');
  const list = page
    .locator('#example-selection-list')
    .getByRole('listbox', { name: 'Items', exact: true });
  await list.getByRole('option', { name: 'Table', exact: true }).click();
  await list
    .getByRole('option', { name: 'Table', exact: true })
    .press('ArrowDown');
  await expect(
    list.getByRole('option', { name: 'Board', exact: true }),
  ).toHaveAttribute('aria-selected', 'true');
});
