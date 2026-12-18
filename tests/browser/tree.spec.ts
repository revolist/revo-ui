import { expect, test, type Locator } from '@playwright/test';

/** The row a focused list names as active. */
const activeRow = (list: Locator) =>
  list.locator(
    'xpath=//*[@id=string(ancestor-or-self::*[@aria-activedescendant][1]/@aria-activedescendant)]',
  );
for (const theme of ['light', 'dark']) {
  test(`tree supports keyboard selection in ${theme}`, async ({ page }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('revo-ui-theme', value),
      theme,
    );
    await page.goto('/components/tree/');
    const tree = page.getByRole('tree', { name: 'Files' });
    const folder = tree.getByRole('treeitem', { name: /Projects/ });
    await expect(folder.locator('.rv-tree-disclosure svg')).toBeVisible();
    // The tree keeps focus and names its active row.
    await tree.focus();
    await expect(activeRow(tree)).toHaveText(/Projects/);
    await page.keyboard.press('ArrowRight');
    const file = tree.getByRole('treeitem', { name: 'Product brief' });
    await expect(activeRow(tree)).toHaveText('Product brief');
    await page.keyboard.press('Enter');
    await expect(file).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(activeRow(tree)).toHaveText(/Projects/);
    await expect(tree).toBeFocused();
  });
}
