import { test, expect, type Locator, type Page } from '@playwright/test';

const dashboard = '/components/dashboard/?view=workspace';
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const historyButton = (page: Page, name: 'Undo' | 'Redo') =>
  page
    .getByRole('group', { name: 'Layout history' })
    .getByRole('button', { name: new RegExp('^' + name + '\\b') });
const widget = (page: Page, name: string) =>
  page.getByRole('article', { name, exact: true });
async function clickWidgetAction(action: Locator) {
  await action.locator('xpath=ancestor::article[1]').hover();
  await action.click();
}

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
test('reveals card actions without changing the header or card height', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(dashboard);
  const card = widget(page, 'Average order value');
  const header = card.locator('header');
  const tools = header.locator('.sales-widget-tools');
  const title = header.getByText('Average order value', { exact: true });
  const action = header.getByRole('button', {
    name: 'Expand Average order value',
  });

  await expect(tools).toHaveCSS('opacity', '0');
  const before = (await card.boundingBox())!;
  const headerBefore = (await header.boundingBox())!;
  const titleBefore = (await title.boundingBox())!;
  await card.hover();
  await expect(tools).toHaveCSS('opacity', '1');
  expect((await title.boundingBox())!.width).toBeLessThan(titleBefore.width);
  expect((await header.boundingBox())!.height).toBe(headerBefore.height);
  expect((await card.boundingBox())!.height).toBe(before.height);
  const buttons = (await tools.boundingBox())!;
  expect(buttons.x + buttons.width).toBeCloseTo(
    headerBefore.x + headerBefore.width,
    0,
  );

  await page.mouse.move(0, 0);
  await expect(tools).toHaveCSS('opacity', '0');
  await action.press('Tab');
  await expect(tools).toHaveCSS('opacity', '1');
  await expect(
    header.getByRole('button', { name: 'Fix size of Average order value' }),
  ).toBeFocused();
});

test('edits immediately, cancels a preview and starts fresh on reload', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A stale layout from an older example must neither load nor be overwritten.
  const legacyStorageKey = 'revo-ui:sales-layout:1';
  await page.addInitScript(
    (key) => localStorage.setItem(key, '[]'),
    legacyStorageKey,
  );
  await page.goto(dashboard);
  await expect(
    page.getByRole('toolbar', { name: 'Widget grid controls' }),
  ).toBeVisible();
  await expect(button(page, 'Edit layout')).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Period' })).toHaveCount(0);
  await expect(button(page, 'Dark theme')).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: 'Widget grid' }).getByRole('article'),
  ).toHaveCount(8);
  await expect(button(page, 'Load sample widgets')).toHaveCount(0);
  const revenue = widget(page, 'Total revenue');
  const before = (await revenue.boundingBox())!;
  const target = (await widget(page, 'Gross margin').boundingBox())!;
  const handle = button(page, 'Move Total revenue');
  await drag(page, handle, target.x - before.x, 0, true);
  await expect(historyButton(page, 'Undo')).toBeDisabled();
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
  expect(
    await page.evaluate((key) => localStorage.getItem(key), legacyStorageKey),
  ).toBe('[]');
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Widget grid' }).getByRole('article'),
  ).toHaveCount(8);
  await expect(historyButton(page, 'Undo')).toBeDisabled();
});

test('adds, resizes with the keyboard, removes, undoes, redoes and resets', async ({
  page,
}) => {
  await page.goto(dashboard);
  await expect(
    page.getByRole('region', { name: 'Widget grid' }).getByRole('article'),
  ).toHaveCount(8);
  const add = button(page, 'Add widget');
  await expect(add).toHaveText('');
  await expect(add).not.toHaveAttribute('title');
  await add.hover();
  const hint = page.getByRole('tooltip');
  await expect(hint).toHaveText('Add widget');
  await page.mouse.move(0, 0);
  await expect(hint).toHaveCount(0);
  await add.focus();
  await expect(hint).toHaveText('Add widget');
  await add.press('Enter');
  await expect(hint).toHaveCount(0);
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
  await clickWidgetAction(button(page, 'Remove Monthly orders'));
  await expect(orders).toHaveCount(0);
  await expect(historyButton(page, 'Undo')).toHaveAccessibleName('Undo 3');
  await historyButton(page, 'Undo').click();
  await expect(orders).toBeVisible();
  await expect(historyButton(page, 'Undo')).toHaveAccessibleName('Undo 2');
  await expect(historyButton(page, 'Redo')).toHaveAccessibleName('Redo 1');
  await historyButton(page, 'Redo').click();
  await expect(orders).toHaveCount(0);
  await clickWidgetAction(button(page, 'Remove Orders'));
  await expect(widget(page, 'Orders')).toHaveCount(0);
  await button(page, 'Reset layout').click();
  await expect(widget(page, 'Orders')).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Widget grid' }).getByRole('article'),
  ).toHaveCount(8);
});

test('keeps content usable in the gallery and returns focus', async ({
  page,
}) => {
  await page.goto('/components/dashboard/');
  const channel = widget(page, 'Revenue by channel');
  const shares = (await channel.innerText()).match(/\d+%/g) ?? [];
  expect(shares.reduce((sum, value) => sum + parseInt(value, 10), 0)).toBe(100);
  await expect(widget(page, 'Total revenue')).toContainText('$2,618,000');
  await expect(widget(page, 'Revenue by channel')).toContainText('$2.62M');
  await widget(page, 'Product performance')
    .getByRole('button', { name: 'Orders' })
    .click();
  await clickWidgetAction(button(page, 'Expand Revenue vs. budget'));
  await expect(page.getByRole('dialog')).toContainText('Full year 2025');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Expand Revenue vs. budget')).toBeFocused();
  const example = page.locator('#example-widget-grid');
  await example.getByRole('button', { name: 'View code' }).click();
  const usage = example.getByLabel('Widget grid usage');
  await expect(usage).toContainText('const sampleWidgets');
  await expect(usage).toContainText('onLayoutChange={setLayout}');
  await button(page, 'Full source').click();
  await expect(usage).toContainText('WidgetGridToolbar');
});

test('places a dropped widget immediately and still animates undo', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(dashboard);
  const revenue = widget(page, 'Total revenue');
  const before = (await revenue.boundingBox())!;
  const target = (await widget(page, 'Gross margin').boundingBox())!;
  await revenue.evaluate((node) => {
    const animate = node.animate.bind(node);
    node.animate = (...args) => {
      node.setAttribute('data-animated', '');
      return animate(...args);
    };
  });

  await drag(page, button(page, 'Move Total revenue'), target.x - before.x, 0);
  await expect(historyButton(page, 'Undo')).toBeEnabled();
  expect((await revenue.boundingBox())!.x).toBe(target.x);
  await expect(revenue).not.toHaveAttribute('data-animated');

  await historyButton(page, 'Undo').click();
  await expect(revenue).toHaveAttribute('data-animated');
  await expect
    .poll(async () => (await revenue.boundingBox())!.x)
    .toBe(before.x);
});

test('moves a custom card with its own controls and stacks on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/api/dashboard/');
  const orders = widget(page, 'Orders');
  const revenue = widget(page, 'Total revenue');
  const details = orders.getByRole('button', { name: 'Details' });
  const move = orders.getByRole('button', { name: 'Move orders' });

  await expect(orders).toBeVisible();
  expect((await orders.boundingBox())!.y).toBeGreaterThan(
    (await revenue.boundingBox())!.y,
  );
  await expect(orders.locator('[data-rv-resize]')).toHaveCount(0);
  await details.click();
  await expect(orders).toContainText('846 completed this period');
  await move.press('ArrowUp');
  await expect(move).toBeFocused();
  expect((await orders.boundingBox())!.y).toBeLessThan(
    (await revenue.boundingBox())!.y,
  );
  await expect(details).toHaveAttribute('aria-pressed', 'true');
});

test('fits a widget to its expanding content and restores its height on collapse', async ({
  page,
}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/api/dashboard/');
    const ledger = widget(page, 'Ledger summary');
    const cash = widget(page, 'Cash position');
    const before = (await ledger.boundingBox())!.height;
    const distance = () =>
      cash.evaluate(
        (node) =>
          node.getBoundingClientRect().top -
          node.previousElementSibling!.getBoundingClientRect().top,
      );
    const below = await distance();

    await button(page, 'Show entries').click();
    await expect(ledger).toContainText('Operating payments');
    await expect
      .poll(async () => (await ledger.boundingBox())!.height)
      .toBeGreaterThan(before);
    await expect.poll(distance).toBeGreaterThan(below);
    await button(page, 'Hide entries').click();
    await expect
      .poll(async () => (await ledger.boundingBox())!.height)
      .toBe(before);
    await expect.poll(distance).toBe(below);
  }
});

test('stacks and reorders on a phone without losing desktop widths', async ({
  page,
}) => {
  await page.goto(dashboard);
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
  await button(page, 'Add widget').tap();
  const picker = page.getByRole('dialog', { name: 'Add widget' });
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: /Gross profit/ }).tap();
  await expect(widget(page, 'Gross profit')).toBeVisible();
  await expect(picker).toHaveCount(0);
  await page.close();
});

test('searches and inserts one widget at the preview, rejects locked drops and cancels outside', async ({
  page,
}) => {
  await page.goto(dashboard);
  await button(page, 'Add widget').click();
  await clickWidgetAction(button(page, 'Lock Total revenue'));
  await page.getByRole('searchbox').fill('profit');
  const source = button(page, 'Gross profit');
  const target = widget(page, 'Total revenue');
  const profit = widget(page, 'Gross profit');
  await source.dragTo(target);
  await expect(profit).toHaveCount(0);
  await source.dragTo(button(page, 'Add widget'));
  await expect(profit).toHaveCount(0);
  const position = (await widget(page, 'Gross margin').boundingBox())!;
  await source.dragTo(widget(page, 'Gross margin'));
  await expect(profit).toHaveCount(1);
  expect((await profit.boundingBox())!.x).toBeCloseTo(position.x, 0);
  await historyButton(page, 'Undo').click();
  await expect(profit).toHaveCount(0);
  await button(page, 'Close library').click();
  await expect(button(page, 'Unlock Total revenue')).toBeVisible();
  await expect(button(page, 'Resize Total revenue')).toHaveCount(0);
});
test('resizes from the left, removes by dropping and restores with undo', async ({
  page,
}) => {
  await page.goto(dashboard);
  const regions = widget(page, 'Regional targets');
  const before = (await regions.boundingBox())!;
  await drag(page, regions.locator('[data-rv-resize="w"]'), -105, 0);
  const after = (await regions.boundingBox())!;
  expect(after.width).toBeGreaterThan(before.width);
  await expect
    .poll(async () => {
      const box = (await regions.boundingBox())!;
      return box.x + box.width;
    })
    .toBeCloseTo(before.x + before.width, 0);
  const move = (await button(page, 'Move Gross margin').boundingBox())!;
  await page.mouse.move(move.x + 12, move.y + 12);
  await page.mouse.down();
  await page.mouse.move(move.x + 30, move.y + 12);
  const trash = page.getByText('Drop to remove', { exact: true });
  await expect(trash).toBeVisible();
  const bounds = (await trash.boundingBox())!;
  await page.mouse.move(bounds.x + 40, bounds.y + 10);
  await page.mouse.up();
  await expect(widget(page, 'Gross margin')).toHaveCount(0);
  await historyButton(page, 'Undo').click();
  await expect(widget(page, 'Gross margin')).toBeVisible();
});
test('round-trips an exported dashboard and rejects invalid imports without replacing it', async ({
  page,
}) => {
  await page.goto(dashboard);
  await clickWidgetAction(button(page, 'Lock Total revenue'));
  await clickWidgetAction(button(page, 'Fix size of Gross margin'));
  await button(page, 'Layouts').click();
  const download = page.waitForEvent('download');
  await button(page, 'Export layout').click();
  const path = await (await download).path();
  await button(page, 'Order activity').click();
  await expect(widget(page, 'Monthly orders')).toBeVisible();
  await button(page, 'Layouts').click();
  const file = page.getByLabel('Layout file');
  await file.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('[{"id":"invalid"}]'),
  });
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(widget(page, 'Monthly orders')).toBeVisible();
  await file.setInputFiles(path);
  await expect(button(page, 'Fix size of Gross margin')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(button(page, 'Unlock Total revenue')).toBeVisible();
  await expect(widget(page, 'Monthly orders')).toHaveCount(0);
  await button(page, 'Layouts').click();
  await file.setInputFiles({
    name: 'empty.json',
    mimeType: 'application/json',
    buffer: Buffer.from('[]'),
  });
  const canvas = page.getByRole('region', { name: 'Widget grid' });
  await expect(canvas.getByRole('article')).toHaveCount(0);
  await expect(canvas.getByText('No widgets yet')).toHaveCount(0);
  await expect(button(page, 'Add widget')).toBeFocused();
});

test('keeps intentional gaps and lets the user compact them on demand', async ({
  page,
}) => {
  await page.goto(dashboard);
  const autoPack = page.getByRole('switch', { name: 'Auto-pack' });
  await expect(autoPack).toBeChecked();
  await autoPack.click();
  await expect(autoPack).not.toBeChecked();
  const chart = widget(page, 'Revenue vs. budget');
  const top = (await chart.boundingBox())!.y;
  for (const kind of ['Total revenue', 'Gross margin', 'Orders']) {
    await clickWidgetAction(button(page, 'Remove ' + kind));
  }
  expect((await chart.boundingBox())!.y).toBeCloseTo(top, 0);
  await button(page, 'Compact').click();
  await expect
    .poll(async () => (await chart.boundingBox())!.y)
    .toBeLessThan(top);
  await historyButton(page, 'Undo').click();
  await expect
    .poll(async () => (await chart.boundingBox())!.y)
    .toBeCloseTo(top, 0);
});

test('cancels a library placement with Escape and keeps the library usable', async ({
  page,
}) => {
  await page.goto(dashboard);
  await button(page, 'Add widget').click();
  const source = button(page, 'Gross profit');
  await source.scrollIntoViewIfNeeded();
  await drag(page, source, -435, -354, true);
  await expect(widget(page, 'Gross profit')).toHaveCount(0);
  await expect(source).toBeFocused();
  await source.press('Enter');
  await expect(widget(page, 'Gross profit')).toHaveCount(1);
});

test('reaches the last reporting month on a narrow phone without scrolling the page sideways', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 720 },
    hasTouch: true,
  });
  await page.goto(dashboard);
  const chart = widget(page, 'Revenue vs. budget');
  await chart.getByRole('button', { name: /^Dec / }).tap();
  await expect(chart).toContainText('Dec · $306,000');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.close();
});

test('keeps fixed spans through dragging and packing while position remains editable', async ({
  page,
}) => {
  await page.goto(dashboard);
  const revenue = widget(page, 'Total revenue');
  const box = (await revenue.boundingBox())!;
  const fix = button(page, 'Fix size of Total revenue');
  await clickWidgetAction(fix);
  await expect(fix).toHaveAttribute('aria-pressed', 'true');
  await expect(revenue.locator('[data-rv-resize]')).toHaveCount(0);
  const neighbor = (await widget(page, 'Gross margin').boundingBox())!;
  await drag(page, button(page, 'Move Total revenue'), neighbor.x - box.x, 0);
  await expect
    .poll(async () => (await revenue.boundingBox())!.x)
    .toBeCloseTo(neighbor.x, 0);
  await clickWidgetAction(button(page, 'Remove Gross margin'));
  await expect
    .poll(async () => (await revenue.boundingBox())!.x)
    .toBeCloseTo(box.x, 0);
  await button(page, 'Compact').click();
  await expect(fix).toHaveAttribute('aria-pressed', 'true');
  const restored = (await revenue.boundingBox())!;
  expect(restored.width).toBeCloseTo(box.width, 0);
  expect(restored.height).toBeCloseTo(box.height, 0);
  await clickWidgetAction(fix);
  await expect(button(page, 'Resize Total revenue')).toBeVisible();
  await button(page, 'Fix sizes').click();
  await expect(page.locator('[data-rv-resize]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Move / })).toHaveCount(7);
  await historyButton(page, 'Undo').click();
  await expect(button(page, 'Resize Total revenue')).toBeVisible();
});

test('inherits the gallery scheme and resets added widgets on reload', async ({
  page,
}) => {
  await page.goto('/components/dashboard/');
  await button(page, 'Theme').click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-rv-color-scheme',
    'dark',
  );
  await expect(
    page.getByRole('link', { name: 'Open full dashboard' }),
  ).toHaveCount(0);
  await page.goto(dashboard);
  await expect(page.locator('html')).toHaveAttribute(
    'data-rv-color-scheme',
    'dark',
  );
  await button(page, 'Add widget').click();
  await button(page, 'Gross profit').click();
  await expect(widget(page, 'Gross profit')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute(
    'data-rv-color-scheme',
    'dark',
  );
  await expect(widget(page, 'Gross profit')).toHaveCount(0);
  await expect(historyButton(page, 'Undo')).toBeDisabled();
});

test('shrinks a removed widget and honors reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(dashboard);
  // Pause the real animation on insertion so a busy runner cannot miss its keyframes.
  await page.locator('.sales-board').evaluate((board) => {
    const observer = new MutationObserver(() => {
      const animation = board
        .querySelector('[data-sales-exit]')
        ?.getAnimations()[0];
      if (animation) {
        animation.pause();
        observer.disconnect();
      }
    });
    observer.observe(board, { childList: true, subtree: true });
  });
  const revenue = widget(page, 'Total revenue');
  await clickWidgetAction(button(page, 'Remove Total revenue'));
  await expect(revenue).toHaveCount(0);
  const exit = page.locator('[data-sales-exit]');
  await expect(exit).toHaveAttribute('inert');
  const finalScale = await exit.evaluate((node) => {
    const effect = node.getAnimations()[0]?.effect as
      | KeyframeEffect
      | undefined;
    const scale = effect?.getKeyframes().at(-1)?.scale;
    effect?.animation?.play();
    return scale;
  });
  expect(Number(finalScale)).toBeLessThan(1);
  await expect(exit).toHaveCount(0);
  await historyButton(page, 'Undo').click();
  await expect(revenue).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await clickWidgetAction(button(page, 'Remove Total revenue'));
  await expect(revenue).toHaveCount(0);
  await expect(exit).toHaveCount(0);
});

test('fills vacant tracks on demand with dashboard and individual widget controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(dashboard);
  const widgetFill = page.getByRole('combobox', { name: 'Widget stretch' });
  const boardFill = page.getByRole('combobox', { name: 'Fill gaps' });
  const orders = widget(page, 'Orders');
  await clickWidgetAction(button(page, 'Remove Average order value'));
  const base = (await orders.boundingBox())!;

  async function pick(control: Locator, option: string) {
    await control.click();
    await page.getByRole('option', { name: option, exact: true }).click();
  }

  await expect(boardFill).toContainText('Off');
  await pick(boardFill, 'Horizontal');
  await expect
    .poll(async () => (await orders.boundingBox())!.width)
    .toBeGreaterThan(base.width);
  expect((await orders.boundingBox())!.height).toBeCloseTo(base.height, 0);
  await pick(boardFill, 'Off');
  await expect
    .poll(async () => (await orders.boundingBox())!.width)
    .toBeCloseTo(base.width, 0);

  await clickWidgetAction(button(page, 'Expand Orders'));
  await expect(page.getByRole('dialog')).toContainText('Orders');
  await expect(widgetFill).toHaveCount(0);
  await button(page, 'Close').click();
  await button(page, 'Layouts').click();
  const selector = page.getByRole('combobox', { name: 'Widget', exact: true });
  await selector.click();
  await page.getByRole('option', { name: /^Orders ·/ }).click();
  await pick(widgetFill, 'Horizontal');
  await button(page, 'Close').click();
  await expect
    .poll(async () => (await orders.boundingBox())!.width)
    .toBeGreaterThan(base.width);
  await historyButton(page, 'Undo').click();
  await expect
    .poll(async () => (await orders.boundingBox())!.width)
    .toBeCloseTo(base.width, 0);
});
