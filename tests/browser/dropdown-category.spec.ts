import { expect, test } from './gallery-test';

test('groups dropdown-style controls apart from checkboxes and switches', async ({
  page,
}) => {
  await page.goto('/components/multi-selects-autocomplete/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  const dropdowns = nav.getByRole('button', {
    name: 'Dropdowns & pickers',
    exact: true,
  });
  await expect(dropdowns).toHaveAttribute('aria-expanded', 'true');
  const group = nav.locator(
    `[id="${await dropdowns.getAttribute('aria-controls')}"]`,
  );
  for (const name of [
    'Multi/selects, autocomplete',
    'Cascader',
    'Color',
    'Resource selection',
  ]) {
    await expect(group.getByRole('link', { name, exact: true })).toBeVisible();
  }
  await expect(
    group.getByRole('link', { name: 'Selection controls', exact: true }),
  ).toHaveCount(0);
  await group.getByRole('link', { name: 'Cascader', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cascader');
});
