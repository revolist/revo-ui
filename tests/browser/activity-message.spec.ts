import { chooseOption } from './choose-option';
import { expect, test } from './gallery-test';

test.use({ gallerySections: ['activity-messages'] });

test('activity messages remain readable across themes and viewports', async ({
  page,
}, info) => {
  await page.goto('/#activity-messages');
  const message = page.locator('#activity-messages .rv-activity-message');
  await expect(message).toBeVisible();
  await expect(message.locator('.rv-activity-message-header')).toContainText(
    'Priya Shah',
  );
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ['light', 'dark']) {
      await chooseOption(
        page.getByRole('button', { name: 'Theme', exact: true }),
        theme === 'light' ? 'Light' : 'Dark',
      );
      expect(
        await message.evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        ),
      ).toBeLessThanOrEqual(1);
      await message.screenshot({
        path: info.outputPath(`activity-message-${width}-${theme}.png`),
      });
    }
  }
});
