import { setGalleryPreference } from './gallery-preferences';
import { chooseOption } from './choose-option';
import { test, expect } from './gallery-test';

test.use({ gallerySections: ['calendar-and-dates'] });

for (const theme of ['light', 'dark']) {
  test(`blocked range feedback is accessible and recoverable in ${theme}`, async ({
    page,
  }, info) => {
    await page.goto('/#components');
    await chooseOption(
      page.getByRole('button', { name: 'Theme', exact: true }),
      theme === 'light' ? 'Light' : 'Dark',
    );
    await setGalleryPreference(page, 'Animations', false);
    const card = page.locator('.catalog-example').filter({
      has: page.getByRole('heading', { name: 'Range calendar', exact: true }),
    });
    await card.scrollIntoViewIfNeeded();
    const day = (date: string) =>
      card.locator(
        `button[data-calendar-date="${date}"]:not([aria-hidden="true"])`,
      );
    await day('2026-10-10').click();
    await day('2026-10-26').hover();
    await card.screenshot({
      path: info.outputPath(`invalid-band-${theme}.png`),
    });
    await day('2026-10-11').hover();
    await expect(day('2026-10-11')).toHaveAttribute('aria-invalid', 'true');
    await expect(card.getByRole('status')).toHaveText(
      'This date cannot be selected.',
    );
    const descriptionId = await card.getByRole('status').getAttribute('id');
    await expect(day('2026-10-11')).toHaveAttribute(
      'aria-describedby',
      descriptionId!,
    );
    await day('2026-10-11').hover();
    await day('2026-10-11').click();
    await expect(day('2026-10-10')).toHaveAttribute('aria-selected', 'true');
    await expect(day('2026-10-11')).not.toHaveAttribute(
      'aria-selected',
      'true',
    );
    await card.screenshot({
      path: info.outputPath(`invalid-range-${theme}.png`),
    });
    await day('2026-10-11').focus();
    await page.keyboard.press('ArrowRight');
    await expect(day('2026-10-12')).toBeFocused();
    await expect(day('2026-10-12')).not.toHaveAttribute('aria-invalid');
    await expect(card.getByRole('status')).toHaveText('');
    await page.keyboard.press('Enter');
    await expect(day('2026-10-12')).toHaveAttribute('aria-selected', 'true');
    await expect(card.locator('.in-invalid-preview')).toHaveCount(0);
  });
}
