import { test, expect } from './gallery-test';

test.describe('focused gallery fixtures', () => {
  test.use({ gallerySections: ['buttons'] });
  test('mounts only the requested family and keeps its interactions working', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('.catalog-section')).toHaveCount(1);
    await expect(page.locator('#buttons')).toBeVisible();
    await expect(
      page.locator('#ai-assistant, #pdf-viewer, #calendar-and-dates'),
    ).toHaveCount(0);
    const navigation = page.getByRole('navigation', {
      name: 'Component sections',
    });
    await expect(navigation.getByRole('button')).toHaveCount(1);
    await expect(
      navigation.getByRole('link', { name: 'All components', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await navigation
      .getByRole('button', { name: 'Buttons', exact: true })
      .click();
    await expect(
      navigation.getByRole('link', { name: 'Button', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Add task', exact: true }).click();
    await expect(page.locator('output[aria-label="Button action"]')).toHaveText(
      'Add task clicked',
    );
    await page
      .getByRole('searchbox', { name: 'Find a component' })
      .fill('button');
    await expect(page.locator('#buttons')).toBeVisible();
    await expect(
      page.locator('#ai-assistant, #pdf-viewer, #calendar-and-dates'),
    ).toHaveCount(0);
  });
});

test('ordinary gallery fixtures exclude PDF mounting while retaining navigation', async ({
  page,
}) => {
  await page.goto('/#components');
  await expect(page.locator('#buttons')).toBeVisible();
  await expect(page.locator('#pdf-viewer')).toHaveCount(0);
  const navigation = page.getByRole('navigation', {
    name: 'Component sections',
  });
  await navigation.getByRole('button', { name: 'AI', exact: true }).click();
  await expect(
    navigation.getByRole('link', {
      name: 'AI assistant overview',
      exact: true,
    }),
  ).toHaveAttribute('href', '/components/ai-assistant/');
  await expect(
    navigation.getByRole('link', { name: 'AI Assistant', exact: true }),
  ).toHaveAttribute('href', '/components/ai-assistant-panel/');
});
