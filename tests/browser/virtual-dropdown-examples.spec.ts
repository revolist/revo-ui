import { expect, test, type Locator } from '@playwright/test';

const selectPage = '/components/multi-selects-autocomplete/';

test('opening a short multiselect preserves page scroll and popup alignment', async ({
  page,
}) => {
  await page.goto(`${selectPage}#example-multiple-selection`);
  const trigger = page.getByRole('combobox', { name: 'Multiple views' });
  await expect(trigger).toBeInViewport();
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(200);
  await trigger.click();
  const list = page.getByRole('listbox', { name: 'Multiple views' });
  await expect(list).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
  await expect
    .poll(async () => {
      const anchor = (await trigger.boundingBox())!;
      const menu = (await list.boundingBox())!;
      return Math.min(
        Math.abs(menu.y - (anchor.y + anchor.height)),
        Math.abs(anchor.y - (menu.y + menu.height)),
      );
    })
    .toBeLessThan(12);
});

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

for (const kind of ['dropdown', 'multiselect']) {
  test(`opening the virtualized ${kind} preserves scroll and popup alignment`, async ({
    page,
  }) => {
    await page.goto(`${selectPage}#example-virtualized-${kind}`);
    const label = `Virtualized product ${kind}`;
    const trigger = page.getByRole('combobox', { name: label });
    await expect(trigger).toBeInViewport();
    const before = await page.evaluate(() => scrollY);
    expect(before).toBeGreaterThan(200);
    await trigger.click();
    const list = page.getByRole('listbox', { name: label });
    await expect(list).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
    await expect
      .poll(async () => {
        const anchor = (await trigger.boundingBox())!;
        const menu = (await list.boundingBox())!;
        return Math.min(
          Math.abs(menu.y - (anchor.y + anchor.height)),
          Math.abs(anchor.y - (menu.y + menu.height)),
        );
      })
      .toBeLessThan(12);
  });
}

for (const theme of ['light', 'dark']) {
  test(`the virtualized dropdown has a visible field border and keyboard focus in ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (scheme) => localStorage.setItem('revo-ui-theme', scheme),
      theme,
    );
    await page.goto(`${selectPage}#example-virtualized-dropdown`);
    await expect(page.locator('html')).toHaveAttribute(
      'data-rv-color-scheme',
      theme,
    );
    const example = page.locator('#example-virtualized-dropdown');
    const trigger = example.getByRole('combobox', {
      name: 'Virtualized product dropdown',
    });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveCSS('border-top-style', 'solid');
    await expect(trigger).toHaveCSS('border-top-width', '1px');
    await example.getByRole('heading').getByRole('link').focus();
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'solid');
    await expect(trigger).toHaveCSS('outline-width', '2px');
  });
}
