import { expect, test, type Locator } from '@playwright/test';

const selectPage = '/components/multi-selects-autocomplete/';

async function expectWindow(example: Locator, list: Locator) {
  const count = example.getByLabel('Rendered options');
  await expect(count).toHaveText(/^\d+ of 5,000 options rendered$/);
  await expect
    .poll(async () => {
      const rendered = await list.getByRole('option').count();
      const reported = await count.textContent();
      return (
        rendered > 0 &&
        rendered < 75 &&
        reported === `${rendered} of 5,000 options rendered`
      );
    })
    .toBe(true);
}

test('dropdown example mounts only a window while scrolling across 5,000 products', async ({
  page,
}) => {
  await page.goto(selectPage);
  const example = page.locator('#example-virtualized-dropdown');
  const label = 'Virtualized product dropdown';
  const trigger = example.getByRole('combobox', { name: label });
  await trigger.click();
  const list = page.getByRole('listbox', { name: label });
  const first = list.getByRole('option', { name: 'Product 0001' });
  const last = list.getByRole('option', { name: 'Product 5000' });
  await expect(first).toHaveAttribute('aria-setsize', '5000');
  await expect(last).toHaveCount(0);
  await expectWindow(example, list);
  await list.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(last).toBeInViewport();
  await expectWindow(example, list);
  await last.click();
  await expect(trigger).toHaveText('Product 5000');
});

test('multiselect example retains selection as its option rows unmount', async ({
  page,
}) => {
  await page.goto(selectPage);
  const example = page.locator('#example-virtualized-multiselect');
  const label = 'Virtualized product multiselect';
  await example.getByRole('combobox', { name: label }).click();
  const list = page.getByRole('listbox', { name: label });
  const first = list.getByRole('option', { name: 'Product 0001' });
  const last = list.getByRole('option', { name: 'Product 5000' });
  await first.click();
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await list.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(last).toBeInViewport();
  await expectWindow(example, list);
  await last.click();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(first).toHaveCount(0);
  await list.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(first).toHaveAttribute('aria-selected', 'true');
});
