import { expect, test } from './gallery-test';

test.use({ gallerySections: ['time-pickers'] });

test('12-hour picker places the period beside the seconds column', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/#components');
  await page.getByRole('button', { name: 'Choose precise time' }).click();
  const popup = page.locator('.rv-editor-popup--time');
  await expect(
    popup.getByRole('textbox', { name: 'Time', exact: true }),
  ).toHaveCount(0);
  const seconds = popup.getByRole('listbox', { name: 'Time: Second' });
  const period = popup.getByRole('listbox', { name: 'Time: Period' });
  await expect(
    period.getByRole('option', { name: 'PM', selected: true }),
  ).toBeVisible();
  const secondsBounds = (await seconds.boundingBox())!;
  const periodBounds = (await period.boundingBox())!;
  expect(periodBounds.x).toBeGreaterThanOrEqual(
    secondsBounds.x + secondsBounds.width - 1,
  );
  expect(Math.abs(periodBounds.y - secondsBounds.y)).toBeLessThan(2);
  expect((await popup.boundingBox())!.width).toBeLessThanOrEqual(374);
  await period.getByRole('option', { name: 'AM' }).click();
  await expect(
    period.getByRole('option', { name: 'AM', selected: true }),
  ).toBeVisible();
});
