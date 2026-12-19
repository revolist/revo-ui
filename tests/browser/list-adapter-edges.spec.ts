import { expect, test, type Locator } from '@playwright/test';

const activeRow = (list: Locator) =>
  list.locator(
    'xpath=//*[@id=string(ancestor-or-self::*[@aria-activedescendant][1]/@aria-activedescendant)]',
  );

test.beforeEach(async ({ page }) => {
  await page.goto(
    'http://127.0.0.1:4180/tests/browser/fixtures/list-adapter-edges/index.html',
  );
});

test('data Listbox retains its active row when its controlled value stays put', async ({
  page,
}) => {
  const list = page.getByRole('listbox', { name: 'Controlled listbox' });
  await list.focus();
  await page.keyboard.press('End');
  await expect(activeRow(list)).toHaveText('Item 499');
  await expect(activeRow(list)).toHaveAttribute('aria-selected', 'false');
  expect(await list.getByRole('option').count()).toBeLessThan(80);
});

test('Right finds the first enabled direct child of an expanded Tree branch', async ({
  page,
}) => {
  const tree = page.getByRole('tree', { name: 'Tree with a disabled child' });
  await tree.focus();
  await expect(activeRow(tree)).toHaveText('Root');
  await page.keyboard.press('ArrowRight');
  await expect(activeRow(tree)).toHaveText('Enabled child');
});

test('pressing Enter during text composition does not activate a list or tree item', async ({
  page,
}) => {
  const lists = [
    page.getByRole('listbox', { name: 'Controlled listbox' }),
    page.getByRole('listbox', { name: 'Child Listbox' }),
    page.getByRole('tree', { name: 'Tree with a disabled child' }),
  ];
  const updates = page.getByTestId('updates');
  for (const [index, list] of lists.entries()) {
    await list.focus();
    await list.dispatchEvent('keydown', {
      key: 'Enter',
      isComposing: true,
      bubbles: true,
    });
    await list.dispatchEvent('keydown', {
      key: 'Enter',
      keyCode: 229,
      bubbles: true,
    });
    await expect(updates).toHaveText(String(index));
    await list.press('Enter');
    await expect(updates).toHaveText(String(index + 1));
  }
});
