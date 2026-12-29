import { expect, test } from '@playwright/test';

const dashboard = '/components/dashboard/';

test('fills gaps between five empty cards and restores the resized spans', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(dashboard + '#example-resize-and-fill-gaps');
  const example = page.locator('#example-resize-and-fill-gaps');
  const cards = example.getByRole('article');
  await expect(cards).toHaveCount(5);
  const first = example.getByRole('article', { name: 'Card 1' });
  const resize = first.getByRole('button', { name: 'Resize Card 1' });
  const fill = example.getByRole('combobox', { name: 'Fill gaps' });

  async function pick(option: string) {
    await fill.click();
    await page.getByRole('option', { name: option, exact: true }).click();
  }

  await expect(fill).toContainText('Both');
  const filled = (await first.boundingBox())!;
  await pick('Off');
  const original = (await first.boundingBox())!;
  expect(filled.width).toBeGreaterThan(original.width);
  expect(filled.height).toBeGreaterThan(original.height);
  await pick('Horizontal');
  expect((await first.boundingBox())!.width).toBeGreaterThan(original.width);
  expect((await first.boundingBox())!.height).toBe(original.height);
  await pick('Vertical');
  expect((await first.boundingBox())!.width).toBeCloseTo(original.width, 0);
  expect((await first.boundingBox())!.height).toBeGreaterThan(original.height);

  await pick('Off');
  await resize.scrollIntoViewIfNeeded();
  const grip = (await resize.boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    grip.x + grip.width / 2,
    grip.y + grip.height / 2 + 56,
    { steps: 6 },
  );
  await page.mouse.up();
  const manual = (await first.boundingBox())!;
  expect(manual.height).toBeGreaterThan(original.height);

  await pick('Both');
  expect((await first.boundingBox())!.width).toBeGreaterThan(manual.width);
  await pick('Off');
  expect((await first.boundingBox())!.height).toBe(manual.height);
  await example.getByRole('button', { name: 'View code' }).click();
  await expect(example.getByLabel('Resize and fill gaps usage')).toContainText(
    'const sampleWidgets',
  );
});

test('uses the corner to set sizes and redistribute fill without moving the saved origin', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(dashboard + '#example-resize-and-fill-gaps');
  const example = page.locator('#example-resize-and-fill-gaps');
  const first = example.getByRole('article', { name: 'Card 1' });
  const second = example.getByRole('article', { name: 'Card 2' });
  const third = example.getByRole('article', { name: 'Card 3' });
  const fill = example.getByRole('combobox', { name: 'Fill gaps' });
  const leftEdge = first.locator('[data-rv-resize="w"]');
  const topEdge = first.locator('[data-rv-resize="n"]');
  await fill.click();
  await page.getByRole('option', { name: 'Off', exact: true }).click();
  await expect(leftEdge).toBeVisible();
  await expect(leftEdge).toHaveCSS('inset-inline-start', '1px');
  await expect(topEdge).toHaveCSS('inset-block-start', '1px');
  await fill.click();
  await page.getByRole('option', { name: 'Both', exact: true }).click();
  await expect(leftEdge).toBeHidden();
  await expect(topEdge).toBeHidden();

  const original = (await first.boundingBox())!;
  const right = (await second.boundingBox())!;
  const bottom = (await third.boundingBox())!;
  await expect(
    second.getByRole('button', { name: 'Card 2 uses automatic height' }),
  ).toBeVisible();
  await expect(
    second.getByRole('button', { name: 'Set width to Auto for Card 2' }),
  ).toHaveText('4 cols');
  await expect(
    third.getByRole('button', { name: 'Card 3 uses automatic width' }),
  ).toBeVisible();
  await leftEdge.dispatchEvent('keydown', { key: 'ArrowRight' });
  await topEdge.dispatchEvent('keydown', { key: 'ArrowDown' });
  expect(await first.boundingBox()).toEqual(original);

  const handle = first.getByRole('button', { name: 'Resize Card 1' });
  await handle.press('ArrowLeft');
  expect((await first.boundingBox())!.width).toBeLessThan(original.width);
  expect((await second.boundingBox())!.width).toBeGreaterThan(right.width);
  await expect(first).toContainText('7 cols');
  await expect(
    second.getByRole('button', { name: 'Set width to Auto for Card 2' }),
  ).toHaveText('4 cols');

  await second
    .getByRole('button', { name: 'Resize Card 2' })
    .press('ArrowLeft');
  await expect(
    second.getByRole('button', { name: 'Set width to Auto for Card 2' }),
  ).toHaveText('3 cols');
  expect((await second.boundingBox())!.x).toBeCloseTo(right.x, 0);

  await handle.scrollIntoViewIfNeeded();
  const grip = (await handle.boundingBox())!;
  const x = grip.x + grip.width / 2;
  const y = grip.y + grip.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 56, { steps: 6 });
  await expect
    .poll(async () => (await first.boundingBox())!.height)
    .toBeLessThan(original.height);
  await page.mouse.up();
  expect((await first.boundingBox())!.height).toBeLessThan(original.height);
  expect((await second.boundingBox())!.height).toBeCloseTo(
    (await first.boundingBox())!.height,
    0,
  );
  expect((await third.boundingBox())!.height).toBeGreaterThan(bottom.height);
  await handle.press('ArrowUp');
  await handle.press('ArrowUp');
  await expect(first).toContainText('1 row');
  expect((await second.boundingBox())!.height).toBeCloseTo(
    (await first.boundingBox())!.height,
    0,
  );
  for (let step = 0; step < 4; step++) {
    await handle.press('ArrowLeft');
  }
  const autoWidth = first.getByRole('button', {
    name: 'Set width to Auto for Card 1',
  });
  const autoHeight = first.getByRole('button', {
    name: 'Set height to Auto for Card 1',
  });
  await expect(autoWidth).toHaveText('3 cols');
  await expect(autoHeight).toHaveText('1 row');
  expect((await third.boundingBox())!.width).toBeCloseTo(
    (await first.boundingBox())!.width,
    0,
  );
  await expect(
    third.getByRole('button', { name: 'Card 3 uses automatic width' }),
  ).toBeVisible();
  const manual = (await first.boundingBox())!;
  await autoWidth.click();
  const automaticWidth = first.getByRole('button', {
    name: 'Card 1 uses automatic width',
  });
  await expect(automaticWidth).toBeFocused();
  await expect(automaticWidth).toBeDisabled();
  await expect(autoHeight).toHaveText('1 row');
  expect((await first.boundingBox())!.width).toBeGreaterThan(manual.width);

  await autoHeight.press('Enter');
  await expect(
    first.getByRole('button', { name: 'Card 1 uses automatic height' }),
  ).toBeDisabled();
  await expect(automaticWidth).toBeDisabled();
  expect((await first.boundingBox())!.height).toBeGreaterThan(manual.height);
  await expect(
    example.getByRole('combobox', { name: 'Fill gaps' }),
  ).toContainText('Both');
});

test('moves a card below the card it crosses with both-axis fill enabled', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(dashboard + '#example-resize-and-fill-gaps');
  const example = page.locator('#example-resize-and-fill-gaps');
  const mover = example.getByRole('article', { name: 'Card 2' });
  const crossed = example.getByRole('article', { name: 'Card 5' });
  const handle = mover.getByRole('button', { name: 'Move Card 2' });
  await handle.scrollIntoViewIfNeeded();
  const from = (await mover.boundingBox())!;
  const to = (await crossed.boundingBox())!;
  const grip = (await handle.boundingBox())!;
  const x = grip.x + grip.width / 2;
  const y = grip.y + grip.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + to.y - from.y, { steps: 10 });
  await page.mouse.up();

  const above = () =>
    crossed.evaluate(
      (node) =>
        node.getBoundingClientRect().bottom <=
        node
          .parentElement!.querySelector('[aria-label="Card 2"]')!
          .getBoundingClientRect().top,
    );
  await expect.poll(above).toBe(true);
  await expect(example.getByRole('article')).toHaveCount(5);
});

test('keeps custom controls and card content usable in a narrow layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(dashboard + '#example-customize-widget-cards');
  const example = page.locator('#example-customize-widget-cards');
  const revenue = example.getByRole('article', { name: 'Revenue' });
  const invoice = example.getByRole('article', { name: 'Invoice queue' });
  const storage = example.getByRole('article', { name: 'Storage usage' });
  const filter = invoice.getByRole('switch', { name: 'Overdue only' });
  const move = invoice.getByRole('button', { name: 'Move invoice queue' });

  await expect(filter).toBeVisible();
  expect((await invoice.boundingBox())!.y).toBeGreaterThan(
    (await revenue.boundingBox())!.y,
  );
  await filter.click();
  await expect(invoice).toContainText('2 overdue');
  await expect(invoice.getByRole('button', { name: /Resize/ })).toHaveCount(0);
  await move.press('ArrowUp');
  expect((await invoice.boundingBox())!.y).toBeLessThan(
    (await revenue.boundingBox())!.y,
  );
  await expect(filter).toBeChecked();
  const before = (await storage.boundingBox())!.height;
  await storage
    .getByRole('button', { name: 'Resize storage usage' })
    .press('ArrowDown');
  expect((await storage.boundingBox())!.height).toBeGreaterThan(before);
  const donut = storage.getByRole('group', { name: 'Storage allocation' });
  await expect(donut).toBeVisible();
  await expect(donut).toContainText('68%');
  await expect(storage).toContainText('68 GB of 100 GB used');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);

  await example.getByRole('button', { name: 'View code' }).click();
  const usage = example.getByLabel('Customize widget cards usage');
  for (const component of ['RevenueCard', 'InvoiceCard', 'StorageCard']) {
    await expect(usage).toContainText(component);
  }
  await expect(usage).toContainText('DonutChart');
  await example.getByRole('button', { name: 'Full source' }).click();
  await expect(usage).toContainText("from '@revolist/ui/preact'");
});
