import { setGalleryPreference } from './gallery-preferences';
import { chooseOption } from './choose-option';
import { test, expect } from './gallery-test';

for (const theme of ['light', 'dark']) {
  test(`selected surfaces use shared tokens and calendar overrides in ${theme}`, async ({
    page,
  }, info) => {
    await page.goto('/#components');
    await chooseOption(
      page.getByRole('button', { name: 'Theme', exact: true }),
      theme === 'light' ? 'Light' : 'Dark',
    );
    await setGalleryPreference(page, 'Animations', false);
    const calendar = page.locator('#example-calendar');
    await calendar.getByRole('button', { name: /^Choose month:/ }).click();
    const month = calendar.locator('.revo-calendar__month.active');
    await expect(month).toBeVisible();
    const tabs = page.locator('#tabs-and-lists .rv-segmented-switch-item.on');
    const tabBackground = await tabs.evaluate(
      (node) => getComputedStyle(node).backgroundColor,
    );
    const budget = page.getByRole('slider', { name: 'Budget', exact: true });
    const budgetField = budget.locator('xpath=ancestor::label');
    const budgetFill = await budget.evaluate(
      (node) => getComputedStyle(node).backgroundImage,
    );
    expect(budgetFill).toContain('rgb(229, 57, 53)');
    const bubble = budgetField.locator('.rv-slider-field__thumb-value');
    const expectedBubble = await budgetField.evaluate((node) => {
      const probe = document.createElement('span');
      probe.style.background =
        'color-mix(in srgb, var(--range-color) 65%, black)';
      node.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    });
    await expect(bubble).toHaveCSS('background-color', expectedBubble);
    await expect(bubble).toHaveCSS('color', 'rgb(255, 255, 255)');
    await page
      .locator('#tabs-and-lists')
      .screenshot({ path: info.outputPath(`selection-${theme}.png`) });
    // A shared token override must also reach components that used local mixes.
    await page
      .locator('.catalog')
      .evaluate((node) =>
        (node as HTMLElement).style.setProperty(
          '--rv-ui-selected-bg',
          'rgb(10, 20, 30)',
        ),
      );
    await expect(month).not.toHaveCSS('background-color', 'rgb(10, 20, 30)');
    await month.evaluate((node) =>
      (node as HTMLElement).style.setProperty(
        '--revo-calendar-selection-bg',
        'rgb(30, 40, 50)',
      ),
    );
    await expect(month).toHaveCSS('background-color', 'rgb(30, 40, 50)');
    await expect(
      page.locator('.rv-editor-list__item--selected').first(),
    ).toHaveCSS('background-color', 'rgb(10, 20, 30)');
    await expect(tabs).toHaveCSS('background-color', tabBackground);
  });
}
