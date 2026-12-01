import { expect, test } from './gallery-test';

test.use({ gallerySections: ['date-and-time-fields'] });

test('date and date-time field popups omit duplicate inputs', async ({
  page,
}) => {
  await page.goto('/#components');
  for (const name of ['Choose field date', 'Choose field date and time']) {
    await page.getByRole('button', { name, exact: true }).click();
    const popup = page.locator('.rv-editor-popup');
    await expect(popup.locator('.revo-calendar')).toBeVisible();
    await expect(popup.getByRole('textbox')).toHaveCount(0);
    if (name.endsWith('time')) {
      await expect(
        popup.getByRole('listbox', { name: 'Time: Hour' }),
      ).toBeVisible();
    }
    await page.keyboard.press('Escape');
  }
});

test('date and date-time selections still update their fields', async ({
  page,
}) => {
  await page.goto('/#components');
  await page
    .getByRole('button', { name: 'Choose field date', exact: true })
    .click();
  await page
    .locator('.rv-editor-popup [data-calendar-date="2026-10-25"]')
    .click();
  await expect(
    page.getByRole('textbox', { name: 'Date field', exact: true }),
  ).toHaveValue('2026-10-25');
  await page
    .getByRole('button', { name: 'Choose field date and time', exact: true })
    .click();
  const popup = page.locator('.rv-editor-popup');
  await popup.locator('[data-calendar-date="2026-10-25"]').click();
  await popup
    .getByRole('listbox', { name: 'Time: Minute' })
    .getByRole('option', { name: '45', exact: true })
    .click();
  await page.keyboard.press('Control+Enter');
  await expect(
    page.getByRole('textbox', { name: 'Date and time field', exact: true }),
  ).toHaveValue(/2026-10-25T\d\d:45/);
});

test('date-time popup fits the calendar and clock on desktop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#components');
  await page
    .getByRole('button', { name: 'Choose field date and time', exact: true })
    .click();
  const popup = page.locator('.rv-editor-popup');
  const popupBounds = (await popup.boundingBox())!;
  const clockBounds = (await popup
    .locator('.rv-time-selection__clock')
    .boundingBox())!;
  expect(
    popupBounds.x + popupBounds.width - clockBounds.x - clockBounds.width,
  ).toBeLessThanOrEqual(25);
});

test('date-time clock remains scrollable in the popup', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#components');
  await page
    .getByRole('button', { name: 'Choose field date and time', exact: true })
    .click();
  const popup = page.locator('.rv-editor-popup');
  expect((await popup.boundingBox())!.height).toBeLessThan(350);
  expect(
    await popup
      .getByRole('listbox', { name: 'Time: Hour' })
      .evaluate((list) => list.scrollHeight > list.clientHeight),
  ).toBe(true);
});
