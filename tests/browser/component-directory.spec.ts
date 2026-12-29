import { test, expect } from './gallery-test';

test('browse, narrow and open a component from the directory', async ({
  page,
}) => {
  await page.goto('/components/');
  const grid = page.getByRole('navigation', { name: 'All components' });
  const links = grid.getByRole('link');
  const search = page.getByRole('searchbox', {
    name: 'Search components',
    exact: true,
  });
  await page.getByRole('combobox', { name: 'Component category' }).click();
  await page.getByRole('option', { name: 'Buttons', exact: true }).click();
  await expect(links).toHaveCount(4);
  await page.getByRole('combobox', { name: 'Sort components' }).click();
  await page.getByRole('option', { name: 'Name Z–A' }).click();
  await expect(links.first()).toHaveText('Toggle Button');
  await search.fill('calendar');
  await grid.getByRole('button', { name: 'Clear filters' }).click();
  await search.fill('button group');
  await expect(links).toHaveCount(1);
  await expect(
    page.getByRole('status').filter({ hasText: '1 result' }),
  ).toBeVisible();
  await links.first().click();
  await expect(page).toHaveURL(/\/components\/button-group\/$/);
});

test('opens one Search page with two independent playgrounds', async ({
  page,
}) => {
  await page.goto('/components/search-action-bar/');
  await expect(page).toHaveURL('/components/search/#example-search-action-bar');
  await expect(
    page.getByRole('heading', { name: 'Search', level: 1 }),
  ).toBeVisible();

  const sidebar = page.getByRole('navigation', { name: 'Component sections' });
  await expect(
    sidebar.getByRole('link', { name: 'Search', exact: true }),
  ).toHaveAttribute('aria-current', 'location');
  await expect(
    sidebar.getByRole('link', { name: 'Search Action Bar', exact: true }),
  ).toHaveCount(0);

  const search = page.getByRole('region', { name: 'Search Input playground' });
  const actionBar = page.getByRole('region', {
    name: 'Search Action Bar playground',
  });
  await search
    .getByRole('searchbox', { name: 'Search projects' })
    .fill('Horizon');
  await expect(search.getByRole('textbox', { name: 'Query' })).toHaveValue(
    'Horizon',
  );
  await expect(actionBar.getByRole('textbox', { name: 'Query' })).toHaveValue(
    'Atlas',
  );
  await actionBar.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(actionBar.getByRole('textbox', { name: 'Query' })).toHaveValue(
    '',
  );
  await expect(
    search.getByRole('region', { name: 'Live source' }),
  ).toContainText('Horizon');

  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('Search Action Bar');
  await expect(
    sidebar.getByRole('link', { name: 'Search', exact: true }),
  ).toBeVisible();

  const api = page.getByRole('navigation', { name: 'Search API pages' });
  await expect(api.getByRole('link', { name: /SearchInput/ })).toHaveAttribute(
    'href',
    '/api/searchinput/',
  );
  await expect(
    api.getByRole('link', { name: /SearchActionBar/ }),
  ).toHaveAttribute('href', '/api/searchactionbar/');

  await page.goto('/components/search-input/');
  await expect(page).toHaveURL('/components/search/#example-search-input');
});

test('directory previews stay inside their card and leave the link clickable', async ({
  page,
}) => {
  await page.goto('/components/');
  const directory = page.getByRole('navigation', { name: 'All components' });
  for (const width of [1242, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of [
      'Button',
      'Metric Panel',
      'Combobox',
      'Date Picker',
      'Activity timeline',
    ]) {
      const link = directory.getByRole('link', { name, exact: true });
      const card = link.locator('..');
      const sample = card.locator(
        '[aria-hidden="true"][inert] > div > :first-child',
      );
      await card.scrollIntoViewIfNeeded();
      await expect(sample).toBeVisible();
      await expect
        .poll(async () =>
          sample.evaluate((element) => {
            const bounds = element.getBoundingClientRect();
            const box = element
              .closest('[inert]')!
              .parentElement!.getBoundingClientRect();
            return (
              bounds.top > box.top &&
              bounds.left > box.left &&
              bounds.right < box.right
            );
          }),
        )
        .toBe(true);
      await link.click({ trial: true });
    }
  }
});
