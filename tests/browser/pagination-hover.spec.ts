import { test, expect } from './gallery-test';

test.use({ gallerySections: ['pagination'] });

test('pagination supports keyboard navigation', async ({ page }) => {
  await page.goto('/#components');
  const simple = page.getByRole('navigation', {
    name: 'Simple page numbers',
    exact: true,
  });
  const pageFour = simple.getByRole('button', { name: '4', exact: true });
  await expect(simple.locator('[aria-current="page"]')).toHaveText('1');
  await pageFour.focus();
  await pageFour.press('Enter');
  await expect(pageFour).toHaveAttribute('aria-current', 'page');
});

test('native pagination can hide first/last while retaining previous/next and the selector', async ({
  page,
}) => {
  await page.goto('/#pagination');
  const example = page.locator('.catalog-example').filter({
    has: page.getByRole('heading', {
      name: 'Navigation without first/last',
      exact: true,
    }),
  });
  await expect(
    example.getByRole('button', { name: 'First page', exact: true }),
  ).toHaveCount(0);
  await expect(
    example.getByRole('button', { name: 'Last page', exact: true }),
  ).toHaveCount(0);
  await expect(
    example.getByRole('button', { name: 'Previous page', exact: true }),
  ).toBeDisabled();
  await example.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(
    example.getByRole('combobox', { name: 'Page', exact: true }),
  ).toHaveAttribute('data-value', '1');
  await expect(
    example.getByRole('button', { name: 'Previous page', exact: true }),
  ).toBeEnabled();
});
