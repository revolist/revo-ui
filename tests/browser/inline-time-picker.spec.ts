import { expect, test } from './gallery-test';

test.use({ gallerySections: ['time-pickers'] });

test('standalone time picker changes time without an input or popup', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 0, 1, 14, 25));
  await page.goto('/#components');
  const example = page.locator('.inline-time-picker-example');
  await expect(example).toHaveCSS('border-top-width', '1px');
  await expect(example.getByRole('textbox')).toHaveCount(0);
  const hours = example.getByRole('listbox', { name: 'Time: Hour' });
  const minutes = example.getByRole('listbox', { name: 'Time: Minute' });
  await expect(
    hours.getByRole('option', { name: '09', selected: true }),
  ).toBeVisible();
  const initialScroll = await hours.evaluate((element) => element.scrollTop);
  await hours.hover();
  await page.mouse.wheel(0, 120);
  await expect
    .poll(() => hours.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(initialScroll);
  await hours.getByRole('option', { name: '10', exact: true }).click();
  await expect(
    hours.getByRole('option', { name: '10', selected: true }),
  ).toBeVisible();
  await minutes.getByRole('option', { name: '30', selected: true }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(
    minutes.getByRole('option', { name: '31', selected: true }),
  ).toBeVisible();
  await example.getByRole('button', { name: 'Clear' }).click();
  await expect(example.getByRole('option', { selected: true })).toHaveCount(0);
  await example.getByRole('button', { name: 'Now' }).click();
  await expect(
    hours.getByRole('option', { name: '14', selected: true }),
  ).toBeVisible();
  await expect(
    minutes.getByRole('option', { name: '25', selected: true }),
  ).toBeVisible();
  await expect(page.locator('.rv-editor-popup--time')).toHaveCount(0);
});
