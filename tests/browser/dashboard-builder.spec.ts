import { expect, test, type Locator, type Page } from '@playwright/test';

const route = '/components/financial-reporting-dashboard/';

function dashboard(page: Page) {
  return page.getByRole('region', {
    name: 'Financial reporting dashboard',
    exact: true,
  });
}

function card(dash: Locator, name: string) {
  return dash.getByRole('article', { name, exact: true });
}

async function action(item: Locator, name: string) {
  await item.locator('summary').click();
  await item.getByRole('button', { name, exact: true }).click();
}

async function choose(
  page: Page,
  scope: Locator,
  label: string,
  value: string,
) {
  await scope.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: value, exact: true }).click();
}

test('replaces a chart, remaps it, preserves placement and restores the saved result', async ({
  page,
}) => {
  await page.goto(route);
  const dash = dashboard(page);
  const chart = card(dash, 'Monthly revenue');
  await expect(chart).toBeVisible();
  expect((await dash.boundingBox())!.width).toBeGreaterThan(650);
  const before = await chart.evaluate((el) => [
    (el as HTMLElement).style.gridColumn,
    (el as HTMLElement).style.gridRow,
    (el as HTMLElement).dataset.rvWidget,
  ]);

  await action(chart, 'Replace widget');
  const inspector = dash.getByRole('complementary', { name: 'Replace widget' });
  await choose(page, inspector, 'Widget type', 'Pivot table');
  await choose(page, inspector, 'Group by', 'Quarter');
  await expect(inspector.getByRole('rowheader', { name: 'Q4' })).toBeVisible();
  await inspector.getByRole('button', { name: 'Replace', exact: true }).click();
  await expect(chart.getByRole('rowheader', { name: 'Q4' })).toBeVisible();
  expect(
    await chart.evaluate((el) => [
      (el as HTMLElement).style.gridColumn,
      (el as HTMLElement).style.gridRow,
      (el as HTMLElement).dataset.rvWidget,
    ]),
  ).toEqual(before);

  await choose(page, dash, 'Reporting period', 'Jan – Jun 2025');
  await expect(chart.getByRole('rowheader', { name: 'Q4' })).toHaveCount(0);
  await expect(chart.getByRole('rowheader', { name: 'Q1' })).toBeVisible();
  await dash
    .getByRole('button', { name: 'Save dashboard', exact: true })
    .click();
  await expect(dash.getByText('Saved to this browser')).toBeVisible();

  await action(chart, 'Configure');
  const settings = dash.getByRole('complementary', {
    name: 'Configure widget',
  });
  await settings
    .getByRole('textbox', { name: 'Widget title' })
    .fill('Profit by quarter');
  await choose(page, settings, 'Measure', 'Gross profit');
  await settings.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(card(dash, 'Profit by quarter')).toBeVisible();
  await dash.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(chart).toBeVisible();
  await dash.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(card(dash, 'Profit by quarter')).toBeVisible();

  await page.reload();
  await expect(chart.getByRole('rowheader', { name: 'Q1' })).toBeVisible();
  await expect(chart.getByRole('rowheader', { name: 'Q4' })).toHaveCount(0);
});

test('keeps phone editor in bounds and adds widgets through the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  const dash = dashboard(page);
  const first = card(dash, 'Total revenue');
  await expect(first).toBeVisible();
  expect((await dash.boundingBox())!.width).toBeGreaterThan(230);
  await dash.getByRole('button', { name: 'Add widget', exact: true }).click();
  const palette = dash.getByRole('complementary', { name: 'Widget library' });
  const button = palette.getByRole('button', { name: 'Add Pivot table' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(card(dash, 'Pivot table').getByRole('table')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await dash.getByRole('radio', { name: 'Present' }).click();
  await expect(
    dash.getByRole('button', { name: 'Add widget', exact: true }),
  ).toHaveCount(0);
  await expect(card(dash, 'Pivot table').getByRole('table')).toBeVisible();
});

test('previews a palette replacement, cancels cleanly and supports a dark theme', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 980 });
  await page.goto(route);
  const dash = dashboard(page);
  await page.getByRole('button', { name: 'Theme', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-rv-color-scheme',
    'dark',
  );
  const chart = card(dash, 'Monthly revenue');
  await dash.getByRole('button', { name: 'Add widget', exact: true }).click();
  const palette = dash.getByRole('complementary', { name: 'Widget library' });
  const button = palette.getByRole('button', { name: 'Add Pivot table' });
  const start = (await button.boundingBox())!;
  const x = start.x + start.width / 2;
  const y = start.y + start.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 12, y, { steps: 2 });
  const zone = chart.getByRole('button', {
    name: 'Replace Monthly revenue',
    exact: true,
  });
  await expect(zone).toBeVisible();
  const end = (await zone.boundingBox())!;
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, {
    steps: 10,
  });
  await page.mouse.up();
  const inspector = dash.getByRole('complementary', { name: 'Replace widget' });
  await expect(
    inspector
      .getByRole('region', { name: 'Widget preview' })
      .getByRole('table'),
  ).toBeVisible();
  await expect(chart.getByRole('table')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(inspector).toHaveCount(0);
  await expect(chart.getByRole('table')).toHaveCount(0);
});

test('shows unsaved changes after a restore finds no saved dashboard', async ({
  page,
}) => {
  await page.goto(route);
  const dash = dashboard(page);
  await dash
    .getByRole('button', { name: 'Restore dashboard', exact: true })
    .click();
  await expect(
    dash.getByText('No saved dashboard in this browser'),
  ).toBeVisible();

  await action(card(dash, 'Total revenue'), 'Configure');
  const inspector = dash.getByRole('complementary', {
    name: 'Configure widget',
  });
  await inspector
    .getByRole('textbox', { name: 'Widget title' })
    .fill('Revenue');
  await inspector.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(dash.getByText('Unsaved changes')).toBeVisible();
});
