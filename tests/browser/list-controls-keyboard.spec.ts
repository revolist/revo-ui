import { createRequire } from 'node:module';
import { expect, test, type Locator, type Page } from '@playwright/test';

const require = createRequire(import.meta.url);
const fixture =
  'http://127.0.0.1:4180/tests/browser/fixtures/list-controls/index.html';
const field = (page: Page, name: string) =>
  page.getByRole('combobox', { name, exact: true });
const after = (page: Page, name: string) =>
  page.getByRole('button', { name: `After ${name}`, exact: true });
const popup = (page: Page) => page.locator('.revo-dropdown-menu:visible');
const highlighted = (page: Page) => popup(page).locator('.focused');

const popups = [
  'Dropdown',
  'Combobox',
  'MultiSelect',
  'Autocomplete',
  'Crew picker',
];

/** The row a focused list names as active. */
function activeRow(list: Locator) {
  return list.locator(
    'xpath=//*[@id=string(ancestor-or-self::*[@aria-activedescendant][1]/@aria-activedescendant)]',
  );
}

async function expectRing(option: Locator, visible = true) {
  await expect(option).toHaveCSS('outline-style', visible ? 'solid' : 'none');
}

test.beforeEach(async ({ page }) => {
  await page.goto(fixture);
});

for (const name of popups) {
  test(`${name} opens with a visible highlight and returns focus on Escape`, async ({
    page,
  }) => {
    await field(page, name).focus();
    await page.keyboard.press('ArrowUp');
    await expectRing(highlighted(page));
    await page.keyboard.press('Escape');
    await expect(popup(page)).toHaveCount(0);
    await expect(field(page, name)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(popup(page)).toBeVisible();
    await page.keyboard.press('Alt+ArrowUp');
    await expect(popup(page)).toHaveCount(0);
    await expect(field(page, name)).toBeFocused();
  });

  test(`Tab closes ${name} and moves on`, async ({ page }) => {
    await field(page, name).focus();
    await page.keyboard.press('ArrowDown');
    await expect(popup(page)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(popup(page)).toHaveCount(0);
    // Chip buttons inside the field come before the next control.
    const inField = field(page, name).getByRole('button');
    for (let left = await inField.count(); left > 0; left--) {
      await page.keyboard.press('Tab');
    }
    await expect(after(page, name)).toBeFocused();
  });
}

test('a list without a text field supports Home, End, Page keys and typing', async ({
  page,
}) => {
  await field(page, 'Dropdown').focus();
  await page.keyboard.press('End');
  await expect(highlighted(page)).toHaveText('Papa');
  for (const [key, label] of [
    ['Home', 'Alpha'],
    ['PageDown', 'Lima'],
    ['PageUp', 'Alpha'],
    ['g', 'Golf'],
    ['r', 'Grape'],
  ]) {
    await page.keyboard.press(key);
    await expect(highlighted(page)).toHaveText(label);
    await expect(highlighted(page)).toBeInViewport();
  }
  await page.keyboard.press('Enter');
  await expect(field(page, 'Dropdown')).toHaveText('Grape');
  await expect(field(page, 'Dropdown')).toBeFocused();
});

for (const name of ['Dropdown', 'Crew picker']) {
  test(`a resting pointer does not steal the highlight in ${name}`, async ({
    page,
  }) => {
    await field(page, name).click();
    await popup(page).getByRole('option', { name: 'Delta' }).hover();
    await expect(highlighted(page)).toContainText('Delta');
    await expectRing(highlighted(page), false);
    for (let press = 0; press < 8; press++) {
      await page.keyboard.press('ArrowDown');
    }
    await expect(highlighted(page)).toContainText('Mike');
    await expectRing(highlighted(page));
  });
}

test('removing chips by keyboard keeps focus in the field', async ({
  page,
}) => {
  for (const name of ['MultiSelect', 'Crew picker']) {
    const chips = field(page, name).getByRole('button');
    for (let left = await chips.count(); left > 0; left--) {
      await chips.last().focus();
      await page.keyboard.press('Enter');
      await expect(chips).toHaveCount(left - 1);
      await expect(left > 1 ? chips.last() : field(page, name)).toBeFocused();
    }
  }
});

test('Retry is reachable by Tab and returns focus to the search', async ({
  page,
}) => {
  await field(page, 'Remote').focus();
  await page.keyboard.press('Enter');
  const retry = popup(page).getByRole('button');
  await expect(retry).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(retry).toBeFocused();
  const before = await page.evaluate(() => window.searches!);
  await page.keyboard.press('Enter');
  await expect
    .poll(() => page.evaluate(() => window.searches!))
    .toBe(before + 1);
  await expect(popup(page).getByRole('textbox')).toBeFocused();
  await expect(retry).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(popup(page)).toHaveCount(0);
  await expect(after(page, 'Remote')).toBeFocused();
});

test('a listbox without a selection is reachable and marks its choice', async ({
  page,
}) => {
  await after(page, 'Remote').focus();
  await page.keyboard.press('Tab');
  const list = page.getByRole('listbox', { name: 'Listbox', exact: true });
  // The list keeps focus and names its active option.
  await expect(list).toBeFocused();
  await expect(activeRow(list)).toHaveText('Alpha');
  await page.keyboard.press('g');
  const golf = list.getByRole('option', { name: 'Golf' });
  await expect(activeRow(list)).toHaveText('Golf');
  await expect(golf).toHaveAttribute('aria-selected', 'true');
  await expectRing(golf);
  expect(
    await golf.evaluate((e) => getComputedStyle(e, '::before').width),
  ).toBe('2px');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('tree', { name: 'Folders' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field(page, 'Search commands')).toBeFocused();
  await page.keyboard.press('PageDown');
  await expectRing(
    page.getByRole('option', { name: 'Lima', exact: true }).last(),
  );
});

test('a tree keeps focus, opens branches and announces positions', async ({
  page,
}) => {
  const tree = page.getByRole('tree', { name: 'Folders' });
  await tree.focus();
  await expect(tree).toBeFocused();
  const rows = () =>
    tree
      .getByRole('treeitem')
      .evaluateAll((items) =>
        items.map((item) =>
          [
            item.textContent,
            item.getAttribute('aria-level'),
            item.getAttribute('aria-posinset'),
            item.getAttribute('aria-setsize'),
          ].join(' '),
        ),
      );
  expect(await rows()).toEqual(['Docs 1 1 2', 'Media 1 2 2']);
  await page.keyboard.press('ArrowRight');
  expect(await rows()).toEqual([
    'Docs 1 1 2',
    'Notes 2 1 2',
    'Plans 2 2 2',
    'Media 1 2 2',
  ]);
  await page.keyboard.press('ArrowRight');
  await expect(activeRow(tree)).toHaveText('Notes');
  await expectRing(activeRow(tree));
  await page.keyboard.press('Enter');
  await expect(activeRow(tree)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(activeRow(tree)).toHaveText('Docs');
  await expect(tree).toBeFocused();
});

for (const theme of ['light', 'dark']) {
  test(`open list controls have no axe violations in ${theme}`, async ({
    page,
  }) => {
    await page.goto(`${fixture}?theme=${theme}`);
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    for (const name of [...popups, 'Remote']) {
      await field(page, name).focus();
      await page.keyboard.press('ArrowDown');
      await expect(popup(page)).toBeVisible();
      await page.waitForFunction(() =>
        document.getAnimations().every((item) => item.playState !== 'running'),
      );
      const violations = await page.evaluate(async () => {
        const { axe } = window as unknown as {
          axe: typeof import('axe-core');
        };
        const values = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
        const result = await axe.run(document.body, {
          runOnly: { type: 'tag', values },
        });
        return result.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target }) => target),
        }));
      });
      expect(violations, name).toEqual([]);
      await page.keyboard.press('Escape');
    }
  });
}
