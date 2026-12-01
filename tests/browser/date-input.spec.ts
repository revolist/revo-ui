import { expect, test } from './gallery-test';

test('date input masks typing, steps date segments, pastes dates, and submits ISO values', async ({
  page,
}) => {
  await page.goto('/components/date-and-time-fields/#example-date-input');
  const example = page.locator('#example-date-input');
  const start = example.getByRole('group', { name: 'Start date' });
  const month = start.getByRole('spinbutton', { name: 'Month' });
  const day = start.getByRole('spinbutton', { name: 'Day' });
  const year = start.getByRole('spinbutton', { name: 'Year' });
  const form = example.locator('form');
  const formState = () =>
    form.evaluate((element: HTMLFormElement) => ({
      valid: element.checkValidity(),
      start: new FormData(element).get('start-date'),
      birth: new FormData(element).get('birth-date'),
    }));

  await month.focus();
  await month.press('ArrowUp');
  await expect(month).toHaveValue('02');
  await expect(day).toHaveValue('29');
  await month.press('ArrowRight');
  await expect(day).toBeFocused();
  await day.press('ArrowUp');
  await expect(day).toHaveValue('01');
  await day.press('ArrowRight');
  await expect(year).toBeFocused();
  await year.press('PageUp');
  await expect(year).toHaveValue('2029');
  expect(await formState()).toEqual({
    valid: true,
    start: '2029-02-01',
    birth: '',
  });

  await year.press('Backspace');
  await expect(year).toHaveValue('202');
  await year.press('9');
  await expect(year).toHaveValue('2029');

  await day.fill('31');
  await expect(day).toHaveAttribute('aria-invalid', 'true');
  expect(await formState()).toEqual({ valid: false, start: '', birth: '' });

  const birth = example.getByRole('group', { name: 'Date of birth' });
  const birthDay = birth.getByRole('spinbutton', { name: 'Day' });
  await expect(birth.getByRole('spinbutton').first()).toHaveAccessibleName(
    'Day',
  );
  await birthDay.focus();
  await page.keyboard.type('29022024');
  await expect(birth.getByRole('spinbutton', { name: 'Year' })).toHaveValue(
    '2024',
  );
  await month.evaluate((input) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '2026-03-20');
    input.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, bubbles: true }),
    );
  });
  expect(await formState()).toEqual({
    valid: true,
    start: '2026-03-20',
    birth: '2024-02-29',
  });

  await form.evaluate((element: HTMLFormElement) => element.reset());
  await expect(month).toHaveValue('01');
  await expect(birthDay).toHaveValue('');
  expect(await formState()).toEqual({
    valid: true,
    start: '2024-01-31',
    birth: '',
  });
});

test('segmented date and date picker update each other from the same ISO date', async ({
  page,
}) => {
  await page.goto(
    '/components/date-and-time-fields/#example-date-input-with-calendar',
  );
  const field = page.getByRole('group', { name: 'Appointment date' });
  const month = field.getByRole('spinbutton', { name: 'Month' });
  const day = field.getByRole('spinbutton', { name: 'Day' });
  const trigger = page.getByRole('button', { name: 'Choose appointment date' });
  const popup = page.getByRole('dialog', { name: 'Appointment calendar' });
  const calendarDay = (date: string) =>
    popup.locator(`[data-calendar-date="${date}"]:not([aria-hidden])`);

  await month.press('ArrowUp');
  await expect(day).toHaveValue('29');
  await trigger.click();
  await expect(calendarDay('2024-02-29')).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await calendarDay('2024-02-15').click();
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(month).toHaveValue('02');
  await expect(day).toHaveValue('15');

  await day.press('Backspace');
  await day.press('Backspace');
  await expect(day).toHaveValue('');
  await trigger.click();
  await expect(popup.locator('[aria-selected="true"]')).toHaveCount(0);
  await calendarDay('2024-02-15').click();
  await expect(day).toHaveValue('15');
});
