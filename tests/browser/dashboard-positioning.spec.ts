import { test, expect } from '@playwright/test';

const dashboard = '/components/dashboard/';
test('horizontal preview, cancel and drop keep neighboring reports in place', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(dashboard + '?view=workspace');
  const card = (name: string) =>
    page.getByRole('article', { name, exact: true });
  const orders = card('Orders');
  const margin = card('Gross margin');
  const chart = card('Revenue vs. budget');
  const left = (await margin.boundingBox())!;
  const right = (await orders.boundingBox())!;
  const top = (await chart.boundingBox())!.y;
  const track = (right.x - left.x) / 3;
  for (const direction of [-1, 1]) {
    for (const cancel of [true, false]) {
      const handle = (await orders
        .getByRole('button', { name: 'Move Orders', exact: true })
        .boundingBox())!;
      const x = handle.x + handle.width / 2,
        y = handle.y + handle.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (const step of [1, 2]) {
        await page.mouse.move(x + direction * track * step, y);
        expect((await margin.boundingBox())!.y).toBe(left.y);
        expect((await chart.boundingBox())!.y).toBe(top);
        expect((await margin.boundingBox())!.x).toBe(
          (direction === -1) === (step === 1) ? left.x : right.x,
        );
      }
      if (cancel) {
        await page.keyboard.press('Escape');
      }
      await page.mouse.up();
      expect((await orders.boundingBox())!.x).toBe(
        (direction === -1) === cancel ? right.x : left.x,
      );
    }
  }
});

test('clearing an adjacent span and switching off fill preserve valid manual boxes', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(dashboard + '#example-resize-and-fill-gaps');
  const example = page.locator('#example-resize-and-fill-gaps');
  const first = example.getByRole('article', { name: 'Card 1' });
  const resize = first.getByLabel('Resize Card 1', { exact: true });
  const fill = example.getByRole('combobox', { name: 'Fill gaps' });
  await resize.press('ArrowLeft');
  await fill.click();
  await page.getByRole('option', { name: 'Off', exact: true }).click();
  await expect(first).toHaveCSS('grid-row-end', 'span 2');
  for (let i = 0; i < 4; i++) {
    await resize.press('ArrowLeft');
  }
  for (let i = 0; i < 5; i++) {
    await example.getByLabel('Move Card 2', { exact: true }).press('ArrowLeft');
  }
  await first.getByLabel('Set width to Auto for Card 1').click();
  expect(errors).toEqual([]);
  await expect(first).toHaveCSS('grid-column-end', 'span 3');
  await expect(first.getByLabel('Card 1 uses automatic width')).toBeVisible();
});

test('undo restores settings and skips unchanged arrangements', async ({
  page,
}) => {
  await page.goto(dashboard + '?view=workspace');
  const toolbar = page.getByRole('toolbar', { name: 'Widget grid controls' });
  const undo = toolbar.getByRole('button', { name: /^Undo/ });
  const fill = toolbar.getByRole('combobox', { name: 'Fill gaps' });
  await toolbar.getByText('Compact').click();
  await expect(undo).toBeDisabled();
  await fill.click();
  await page.getByRole('option', { name: 'Both', exact: true }).click();
  await toolbar.getByRole('switch').click();
  await toolbar.getByText('Reset layout').click();
  await expect(fill).toContainText('Off');
  await expect(toolbar.getByRole('switch')).toBeChecked();
  await undo.click();
  await expect(fill).toContainText('Both');
  await expect(toolbar.getByRole('switch')).not.toBeChecked();
  const revenue = page.getByRole('article', {
    name: 'Total revenue',
    exact: true,
  });
  await revenue.hover();
  await revenue.getByLabel('Fix size of Total revenue').click();
  for (let i = 0; i < 2; i++) {
    await toolbar.getByText('Fix sizes').click();
  }
  await expect(
    revenue.getByLabel('Resize Total revenue', { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByLabel('Resize Orders', { exact: true })).toBeVisible();
});

test('keeps phone reordering separate from desktop geometry', async ({
  page,
}) => {
  await page.goto(dashboard + '#example-resize-and-fill-gaps');
  const example = page.locator('#example-resize-and-fill-gaps');
  const first = example.getByRole('article', { name: 'Card 1' });
  await expect(first).toHaveCSS('grid-column-end', 'span 8');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(first).toHaveCSS('grid-column-end', '-1');
  await first.getByLabel('Move Card 1').press('ArrowDown');
  await expect(example.getByRole('article').first()).toHaveAccessibleName(
    'Card 2',
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(first).toHaveCSS('grid-column-end', 'span 8');
  await expect(example.getByRole('article').first()).toHaveAccessibleName(
    'Card 1',
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(example.getByRole('article').first()).toHaveAccessibleName(
    'Card 2',
  );
});

test('vertical chart swaps tolerate sideways drift without displacing the opposite column', async ({
  page,
}) => {
  await page.setViewportSize({ width: 860, height: 1000 });
  await page.emulateMedia({
    reducedMotion: 'no-preference',
    colorScheme: 'dark',
  });
  await page.goto(dashboard + '?view=workspace');
  const card = (name: string) =>
    page.getByRole('article', { name, exact: true });
  const targets = card('Regional targets');
  const channel = card('Revenue by channel');
  const left = [card('Revenue vs. budget'), card('Product performance')];
  const positions = () => Promise.all(left.map((item) => item.boundingBox()));
  const initial = await positions();
  const top = (await channel.boundingBox())!;
  const bottom = (await targets.boundingBox())!;
  const dx = (top.width + 16) / 4;
  const dy = (bottom.y - top.y) / 4;
  expect(dy).toBeGreaterThan(0);
  for (const cancel of [true, false]) {
    const handle = (await targets
      .getByRole('button', { name: 'Move Regional targets', exact: true })
      .boundingBox())!;
    const x = handle.x + handle.width / 2,
      y = handle.y + handle.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const step of [1, 2, 3, 4]) {
      await page.mouse.move(x - Math.ceil(step / 2) * dx, y - step * dy);
      await expect(channel).toHaveCSS('grid-row-start', step < 2 ? '3' : '7');
      expect(await positions()).toEqual(initial);
    }
    if (cancel) {
      await page.keyboard.press('Escape');
    }
    await page.mouse.up();
    await expect(targets).toHaveCSS('grid-row-start', cancel ? '7' : '3');
    expect(await positions()).toEqual(initial);
  }
});
