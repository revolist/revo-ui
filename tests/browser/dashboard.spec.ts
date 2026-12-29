import { test, expect, type Locator, type Page } from '@playwright/test';

const dashboard = '/components/dashboard/?view=workspace';
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const widget = (page: Page, name: string) =>
  page.getByRole('article', { name, exact: true });
async function drag(
  page: Page,
  handle: Locator,
  dx: number,
  dy: number,
  cancel = false,
) {
  const box = (await handle.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 10 });
  if (cancel) {
    await page.keyboard.press('Escape');
  }
  await page.mouse.up();
}
test('previews, cancels and commits moves and resizes, then restores on reload', async ({
  page,
}) => {
  await page.goto(dashboard);
  await button(page, 'Edit layout').click();
  const revenue = widget(page, 'Total revenue');
  const before = (await revenue.boundingBox())!;
  const target = (await widget(page, 'Gross margin').boundingBox())!;
  const handle = button(page, 'Move Total revenue');
  await drag(page, handle, target.x - before.x, 0, true);
  await expect(button(page, 'Undo')).toBeDisabled();
  expect((await revenue.boundingBox())!.x).toBe(before.x);
  await drag(page, handle, target.x - before.x, 0);
  await expect(page.getByRole('article').first()).toHaveAccessibleName(
    'Gross margin',
  );
  await expect(handle).toBeFocused();
  await drag(page, button(page, 'Resize Total revenue'), 100, 84);
  const larger = (await revenue.boundingBox())!;
  expect(larger.height).toBeGreaterThan(before.height);
  expect(larger.width).toBeGreaterThan(before.width);
  await page.reload();
  await expect(revenue).toBeVisible();
  expect(await revenue.boundingBox()).toMatchObject({
    width: larger.width,
    height: larger.height,
    x: larger.x,
  });
  await expect(page.getByRole('article').first()).toHaveAccessibleName(
    'Gross margin',
  );
  await expect(button(page, 'Move Total revenue')).toHaveCount(0);
});

test('adds, resizes with the keyboard, removes, undoes, redoes and resets', async ({
  page,
}) => {
  await page.goto(dashboard);
  await button(page, 'Add widget').click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Monthly orders/ })
    .click();
  const orders = widget(page, 'Monthly orders');
  await expect(orders).toBeVisible();
  await expect(button(page, 'Move Monthly orders')).toBeFocused();
  const resize = button(page, 'Resize Monthly orders');
  const initial = (await orders.boundingBox())!;
  await resize.press('ArrowDown');
  await expect(resize).toBeFocused();
  expect((await orders.boundingBox())!.height).toBeGreaterThan(initial.height);
  await button(page, 'Remove Monthly orders').click();
  await expect(orders).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(orders).toBeVisible();
  await button(page, 'Redo').click();
  await expect(orders).toHaveCount(0);
  await button(page, 'Remove Orders').click();
  await button(page, 'Reset layout').click();
  await expect(widget(page, 'Orders')).toBeVisible();
});

test('keeps content usable in the gallery, filters all views and returns focus', async ({
  page,
}) => {
  await page.goto('/components/dashboard/');
  const channel = widget(page, 'Revenue by channel');
  const shares = (await channel.innerText()).match(/\d+%/g) ?? [];
  expect(shares.reduce((sum, value) => sum + parseInt(value, 10), 0)).toBe(100);
  await page.getByText('Full year 2025', { exact: true }).first().click();
  await page.getByText('Jan – Jun 2025', { exact: true }).last().click();
  await expect(widget(page, 'Total revenue')).toContainText('$1,117,000');
  await expect(widget(page, 'Revenue by channel')).toContainText('$1.12M');
  await widget(page, 'Product performance')
    .getByRole('button', { name: 'Orders' })
    .click();
  await button(page, 'Expand Revenue vs. budget').click();
  await expect(page.getByRole('dialog')).toContainText('Jan – Jun 2025');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Expand Revenue vs. budget')).toBeFocused();
  await button(page, 'View code').click();
  await button(page, 'Full source').click();
  await expect(page.getByLabel('Report widgets usage')).toContainText(
    'attachDashboardLayout',
  );
});

test('stacks and reorders on a phone without losing desktop widths', async ({
  page,
}) => {
  await page.goto(dashboard);
  await button(page, 'Edit layout').click();
  const before = (await widget(page, 'Total revenue').boundingBox())!;
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => (await widget(page, 'Gross margin').boundingBox())!.y)
    .toBeGreaterThan(before.y + 100);
  await button(page, 'Move Gross margin').press('ArrowUp');
  await expect(page.getByRole('article').first()).toHaveAccessibleName(
    'Gross margin',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect
    .poll(
      async () => (await widget(page, 'Total revenue').boundingBox())!.width,
    )
    .toBeCloseTo(before.width, 0);
});

test('moves a phone widget with touch', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Native touch injection uses Chromium');
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await page.goto(dashboard);
  await button(page, 'Edit layout').tap();
  const box = (await button(page, 'Move Total revenue').boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const x = box.x + 30,
    y = box.y + 10;
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }],
  });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x, y: y + 165 }],
  });
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await expect(page.getByRole('article').first()).toHaveAccessibleName(
    'Gross margin',
  );
  await page.close();
});
