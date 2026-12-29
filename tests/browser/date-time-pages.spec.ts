import { expect, test } from '@playwright/test';

for (const width of [1280, 390]) {
  test(`calendar, time and date/time field pages have distinct examples at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/components/calendar-and-dates/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Calendar and dates',
    );
    await expect(page.locator('#example-calendar')).toBeVisible();
    await expect(page.locator('.rv-date-time-field')).toHaveCount(0);
    await expect(
      page.locator(
        '#example-time-picker-options, #example-date-and-time-fields, #example-shared-date-time-editor-options, #example-date-and-time-calendar',
      ),
    ).toHaveCount(0);
    await page.goto('/components/time-pickers/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Time pickers',
    );
    await expect(
      page.getByRole('textbox', { name: 'Time field', exact: true }),
    ).toBeVisible();
    await page
      .getByRole('button', { name: 'Choose business time', exact: true })
      .click();
    await expect(page.locator('.rv-editor-popup--time')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(
      page.locator('#example-calendar, #example-date-and-time-fields'),
    ).toHaveCount(0);
    await page.goto('/components/date-and-time-fields/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Date and time fields',
    );
    await expect(
      page.locator('#example-shared-date-time-editor-options'),
    ).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Time field', exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Choose field date and time', exact: true })
      .click();
    await expect(page.locator('.rv-editor-popup .revo-calendar')).toBeVisible();
    await page.keyboard.press('Escape');
    await page
      .getByRole('button', { name: 'Choose start time', exact: true })
      .click();
    await expect(page.locator('.rv-editor-popup--time')).toBeVisible();
    await page.keyboard.press('Escape');
  });
}

test('date/time APIs and old calendar example links lead to their new categories', async ({
  page,
}) => {
  await page.goto('/api/datetimefield/');
  await expect(
    page.getByRole('link', {
      name: 'View Date and Time Field examples →',
      exact: true,
    }),
  ).toHaveAttribute('href', '/components/date-time-field/');
  await page.goto('/api/temporalpicker/');
  await expect(
    page.getByRole('link', {
      name: 'View Date & Time Picker examples →',
      exact: true,
    }),
  ).toHaveAttribute('href', '/components/date-and-time-picker/');
  await expect(
    page.getByRole('link', {
      name: 'View Time Picker examples →',
      exact: true,
    }),
  ).toHaveAttribute('href', '/components/time-picker/');
  for (const [anchor, route] of [
    ['time-picker-options', 'time-picker'],
    ['date-and-time-calendar', 'date-time-field'],
    ['date-and-time-fields', 'date-time-field'],
    ['date-field-with-calendar-and-time-popup', 'date-time-field'],
    ['shared-date-time-editor-options', 'date-and-time-picker'],
  ]) {
    await page.goto(`/components/calendar-and-dates/#example-${anchor}`);
    await expect(page).toHaveURL(
      new RegExp(`/components/${route}/#example-${anchor}$`),
    );
    await expect(page.locator(`#example-${anchor}`)).toBeVisible();
  }
});

for (const [locale, timezoneId] of [
  ['en-IN', 'Asia/Kolkata'],
  ['ar-LB', 'Asia/Beirut'],
]) {
  test.describe(`date picker keyboard selection in ${timezoneId}`, () => {
    test.use({ locale, timezoneId });

    test('keeps focus inside the calendar and commits the same civil date', async ({
      page,
    }) => {
      await page.goto('/components/calendar-and-dates/');
      const trigger = page.getByRole('button', {
        name: 'Choose due date',
        exact: true,
      });
      await trigger.focus();
      await page.keyboard.press('Enter');
      const popup = page.getByRole('dialog', { name: 'Due date', exact: true });
      await expect(
        popup.locator('[data-calendar-date="2026-10-24"]'),
      ).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(
        popup.locator('[data-calendar-date="2026-10-25"]'),
      ).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('textbox', { name: 'Due date', exact: true }),
      ).toHaveValue('2026-10-25');
      await expect(popup).toBeHidden();
      await expect(trigger).toBeFocused();

      await page.keyboard.press('Enter');
      await expect(
        popup.locator('[data-calendar-date="2026-10-25"]'),
      ).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(popup).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test('submits the ISO date from a localized required field and can keep the calendar open', async ({
      page,
    }) => {
      await page.goto('/components/calendar-and-dates/');
      const input = page.getByRole('textbox', {
        name: 'Second date',
        exact: true,
      });
      const form = page.locator('form').filter({ has: input });
      const submittedDate = () =>
        form.evaluate((element: HTMLFormElement) =>
          new FormData(element).get('secondDate'),
        );
      await expect(input).toHaveValue('24/10/2026');
      expect(await submittedDate()).toBe('2026-10-24');
      await page
        .getByRole('button', { name: 'Clear second date', exact: true })
        .click();
      expect(
        await form.evaluate((element: HTMLFormElement) =>
          element.checkValidity(),
        ),
      ).toBe(false);
      await input.fill('25/10/2026');
      expect(
        await form.evaluate((element: HTMLFormElement) =>
          element.checkValidity(),
        ),
      ).toBe(true);
      expect(await submittedDate()).toBe('2026-10-25');
      await page
        .getByRole('button', { name: 'Choose second date', exact: true })
        .click();
      const popup = page.getByRole('dialog', {
        name: 'Second date',
        exact: true,
      });
      await popup.locator('[data-calendar-date="2026-10-23"]').click();
      await expect(popup).toBeVisible();
      await expect(input).toHaveValue('23/10/2026');
      expect(await submittedDate()).toBe('2026-10-23');
      await form.evaluate((element: HTMLFormElement) => element.reset());
      await expect(input).toHaveValue('24/10/2026');
      expect(await submittedDate()).toBe('2026-10-24');
      expect(
        await form.evaluate((element: HTMLFormElement) =>
          element.checkValidity(),
        ),
      ).toBe(true);
    });
  });
}
