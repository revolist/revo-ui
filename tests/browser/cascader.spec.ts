import { expect, test, type Locator } from '@playwright/test';

/** The row a focused list names as active. */
const activeRow = (list: Locator) =>
  list.locator(
    'xpath=//*[@id=string(ancestor-or-self::*[@aria-activedescendant][1]/@aria-activedescendant)]',
  );
for (const theme of ['light', 'dark']) {
  test(`cascader selects a leaf by keyboard in ${theme}`, async ({ page }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('revo-ui-theme', value),
      theme,
    );
    await page.goto('/components/cascader/');
    const trigger = page.getByRole('button', { name: /^Location:/ });
    await trigger.click();
    const tree = page.getByRole('tree', { name: 'Location' });
    await expect(tree).toBeFocused();
    await expect(activeRow(tree)).toHaveText(/Europe/);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(activeRow(tree)).toHaveText('Portugal');
    await page.keyboard.press('Enter');
    await expect(trigger).toContainText('Portugal');
    await expect(trigger).toBeFocused();
  });
}
