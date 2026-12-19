import { createRequire } from 'node:module';
import { expect, test, type Locator, type Page } from '@playwright/test';

const require = createRequire(import.meta.url);
const fixture =
  'http://127.0.0.1:4180/tests/browser/fixtures/long-lists/index.html';

test.beforeEach(async ({ page }) => {
  await page.goto(fixture);
});

/** The row a focused list, or its field, names as active. */
async function activeRow(page: Page, owner: Locator) {
  const id = await owner.getAttribute('aria-activedescendant');
  expect(id).toBeTruthy();
  return page.locator(`[id="${id}"]`);
}

/** Text, position and set size, as a screen reader announces them. */
const announced = (row: Locator) =>
  row.evaluate((element) => [
    element.textContent?.trim(),
    element.getAttribute('aria-posinset'),
    element.getAttribute('aria-setsize'),
  ]);

/** The row lies wholly inside the part of its scroller that shows. */
async function expectShown(row: Locator, scroller: Locator) {
  const box = (await scroller.boundingBox())!;
  const bounds = (await row.boundingBox())!;
  expect(bounds.y).toBeGreaterThanOrEqual(box.y - 1);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(box.y + box.height + 1);
}

const listbox = (page: Page) =>
  page.getByRole('listbox', { name: 'Long listbox' });

test('a long listbox renders a window and reaches its last row with End', async ({
  page,
}) => {
  const list = listbox(page);
  expect(await list.getByRole('option').count()).toBeLessThan(60);
  // The spacer keeps the full scroll height of 5000 rows.
  const scroller = list.locator('xpath=..');
  expect(
    await scroller.evaluate((element) => element.scrollHeight),
  ).toBeGreaterThan(5000 * 20);
  await list.focus();
  await page.keyboard.press('End');
  const last = await activeRow(page, list);
  expect(await announced(last)).toEqual(['Item 4999', '5000', '5000']);
  await expectShown(last, scroller);
  expect(await list.getByRole('option').count()).toBeLessThan(60);
  await page.keyboard.press('Home');
  expect(await announced(await activeRow(page, list))).toEqual([
    'Item 0000',
    '1',
    '5000',
  ]);
});

test('PageDown and type-ahead reach rows that were not rendered', async ({
  page,
}) => {
  const list = listbox(page);
  const scroller = list.locator('xpath=..');
  await list.focus();
  for (let page_ = 0; page_ < 6; page_++) {
    await page.keyboard.press('PageDown');
  }
  const paged = await activeRow(page, list);
  expect(await announced(paged)).toEqual(['Item 0060', '61', '5000']);
  await expectShown(paged, scroller);
  await expect(list.getByRole('option', { name: 'Zebra' })).toHaveCount(0);
  await page.keyboard.press('z');
  const zebra = await activeRow(page, list);
  expect(await announced(zebra)).toEqual(['Zebra', '3211', '5000']);
  await expect(zebra).toHaveAttribute('aria-selected', 'true');
  await expectShown(zebra, scroller);
});

test('scrolling a long list renders the rows that come into view', async ({
  page,
}) => {
  const list = listbox(page);
  const scroller = list.locator('xpath=..');
  await scroller.evaluate((element) => {
    element.scrollTop = element.scrollHeight / 2;
  });
  // Whatever row sits in the middle of the view is a rendered option.
  await expect
    .poll(() =>
      scroller.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const hit = element.ownerDocument.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        );
        return Number(
          hit?.closest('[role="option"]')?.getAttribute('aria-posinset') ?? 0,
        );
      }),
    )
    .toBeGreaterThan(2400);
  expect(await list.getByRole('option').count()).toBeLessThan(60);
});

test('a long list keeps its scroll geometry when only row spacing changes', async ({
  page,
}) => {
  const list = listbox(page);
  const scroller = list.locator('xpath=..');
  const height = () => scroller.evaluate((element) => element.scrollHeight);
  const before = await height();

  await list.evaluate((element) => {
    // A class or theme can change layout without changing each row's height.
    element.style.rowGap = `${parseFloat(getComputedStyle(element).rowGap) + 4}px`;
  });
  await expect.poll(height).toBe(before + 4999 * 4);

  await list.focus();
  await page.keyboard.press('End');
  const last = await activeRow(page, list);
  await expectShown(last, scroller);
  expect(await announced(last)).toEqual(['Item 4999', '5000', '5000']);
});

test('a long dropdown keeps its active row rendered and in view', async ({
  page,
}) => {
  const trigger = page.getByRole('combobox', { name: 'Long dropdown' });
  await trigger.focus();
  await page.keyboard.press('End');
  const menu = page.locator('.revo-dropdown-menu:visible .dropdown-options');
  const highlighted = menu.locator('.focused');
  expect(await menu.getByRole('option').count()).toBeLessThan(60);
  const last = highlighted;
  expect(await announced(last)).toEqual(['Item 4999', '5000', '5000']);
  await expectShown(last, menu);
  await page.keyboard.press('z');
  const zebra = highlighted;
  expect(await announced(zebra)).toEqual(['Zebra', '3211', '5000']);
  await expectShown(zebra, menu);
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveText('Zebra');
});

test('a long tree announces level and position of rows far down', async ({
  page,
}) => {
  const tree = page.getByRole('tree', { name: 'Long tree' });
  await tree.focus();
  await page.keyboard.press('End');
  const last = await activeRow(page, tree);
  expect(await announced(last)).toEqual(['Second 399', '2', '2']);
  await expect(last).toHaveAttribute('aria-level', '2');
  await expectShown(last, tree.locator('xpath=..'));
  await page.keyboard.press('ArrowLeft');
  const folder = await activeRow(page, tree);
  expect(await announced(folder)).toEqual(['Folder 399', '400', '400']);
  expect(await tree.getByRole('treeitem').count()).toBeLessThan(60);
});

for (const kind of ['page', 'html', 'body']) {
  test(`a long list that scrolls with the page (${kind}) renders a window`, async ({
    page,
  }) => {
    await page.goto(`${fixture}?case=${kind}`);
    const list = page.getByRole('listbox', { name: 'Page listbox' });
    // Below the fold: a few rows only, and no extra page height above.
    expect(await list.getByRole('option').count()).toBeLessThan(60);
    const scroller =
      kind === 'body' ? page.locator('body') : page.locator('html');
    await scroller.evaluate((element) => {
      const root = element.ownerDocument.scrollingElement!;
      const target = element === root ? element : element;
      target.scrollTop = 1500 + 2500 * 36;
    });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const hit = document.elementFromPoint(160, 400);
          return Number(
            hit?.closest('[role="option"]')?.getAttribute('aria-posinset') ?? 0,
          );
        }),
      )
      .toBeGreaterThan(2000);
    expect(await list.getByRole('option').count()).toBeLessThan(80);
    await list.focus();
    await page.keyboard.press('End');
    const last = await activeRow(page, list);
    expect(await announced(last)).toEqual(['Item 4999', '5000', '5000']);
    await expect(last).toBeInViewport();
  });
}

test('rows of different heights render every row instead of hanging', async ({
  page,
}) => {
  await page.goto(`${fixture}?case=mixed`);
  const tree = page.getByRole('tree', { name: 'Mixed tree' });
  await expect(tree.getByRole('treeitem')).toHaveCount(400);
  const scroller = tree.locator('xpath=..');
  await scroller.evaluate((element) => {
    element.scrollTop = element.scrollHeight / 2;
  });
  await tree.focus();
  await page.keyboard.press('End');
  const last = await activeRow(page, tree);
  expect(await announced(last)).toEqual([
    'Item 0399 with a long label that wraps onto more lines',
    '400',
    '400',
  ]);
  await expectShown(last, scroller);
});

test('a list that grows past the threshold while scrolled keeps its place', async ({
  page,
}) => {
  await page.goto(`${fixture}?case=grow`);
  const list = page.getByRole('listbox', { name: 'Growing listbox' });
  const scroller = list.locator('xpath=..');
  await scroller.evaluate((element) => {
    element.scrollTop = 1500;
  });
  const before = await scroller.evaluate((element) => element.scrollTop);
  await page.getByRole('button', { name: 'Add rows' }).click();
  await expect(list.getByRole('option').first()).toHaveAttribute(
    'aria-setsize',
    '120',
  );
  expect(await list.getByRole('option').count()).toBeLessThan(60);
  expect(await scroller.evaluate((element) => element.scrollTop)).toBe(before);
  const middle = await scroller.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    );
    return hit?.closest('[role="option"]')?.textContent ?? '';
  });
  expect(middle).toMatch(/^Item 00[4-5]\d$/);
});

test('virtualScroll: false in a dropdown config renders every option', async ({
  page,
}) => {
  await page.goto(`${fixture}?case=off`);
  await page.getByRole('combobox', { name: 'Full dropdown' }).click();
  const menu = page.locator('.revo-dropdown-menu:visible .dropdown-options');
  await expect(menu.getByRole('option')).toHaveCount(5000);
  await expect(menu.locator('[data-spacer]')).toHaveCount(0);
});

for (const theme of ['light', 'dark']) {
  test(`long lists have no axe violations in ${theme}`, async ({ page }) => {
    await page.goto(`${fixture}?theme=${theme}`);
    await page.getByRole('combobox', { name: 'Long dropdown' }).click();
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const violations = await page.evaluate(async () => {
      const result = await (
        window as unknown as {
          axe: {
            run: (
              context: Document,
              options: object,
            ) => Promise<{ violations: { id: string }[] }>;
          };
        }
      ).axe.run(document, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      });
      return result.violations.map((violation) => violation.id);
    });
    expect(violations).toEqual([]);
  });
}

test('autocomplete can opt out of windowing', async ({ page }) => {
  await page.goto(`${fixture}?case=autocomplete&window=off`);
  const field = page.getByRole('combobox', { name: 'Long combobox' });
  await field.fill('Item 0');
  const menu = page.getByRole('listbox', { name: 'Long combobox' });
  await expect(menu.getByRole('option')).toHaveCount(1000);
  await expect(menu.locator('[data-spacer]')).toHaveCount(0);
});

test('autocomplete applies a custom window after filtering', async ({
  page,
}) => {
  await page.goto(`${fixture}?case=autocomplete`);
  const field = page.getByRole('combobox', { name: 'Long combobox' });
  await field.fill('Item 004');
  const menu = page.getByRole('listbox', { name: 'Long combobox' });
  await expect(menu.getByRole('option').first()).toHaveAttribute(
    'aria-setsize',
    '10',
  );
  await expect.poll(() => menu.getByRole('option').count()).toBeLessThan(10);
  await expect(field).toBeFocused();
  await field.press('ArrowDown');
  await expect(await activeRow(page, field)).toBeVisible();
});
