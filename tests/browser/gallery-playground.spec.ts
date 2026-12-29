import { expect, test } from './gallery-test';

test('Button playground applies and resets properties and keeps source in sync', async ({
  page,
}) => {
  await page.goto('/components/button/');
  const playground = page.getByRole('region', { name: 'Component playground' });
  const preview = playground.getByRole('radiogroup', { name: 'Preview' });
  const properties = playground.getByRole('complementary', {
    name: 'Properties',
  });
  const source = playground.getByRole('region', { name: 'Live source' });
  const add = playground.getByRole('button', {
    name: 'Add member',
    exact: true,
  });

  await expect(
    playground.getByText('3 members', { exact: true }),
  ).toBeVisible();
  await add.click();
  await expect(
    playground.getByText('4 members', { exact: true }),
  ).toBeVisible();
  await playground.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(
    playground.getByText('3 members', { exact: true }),
  ).toBeVisible();

  await preview.getByRole('radio', { name: 'Button', exact: true }).click();
  await expect(playground.getByText('Design workspace')).toHaveCount(0);
  await properties
    .getByRole('textbox', { name: 'Label' })
    .fill('Invite teammate');
  await properties.getByRole('radio', { name: 'Outline', exact: true }).click();
  await properties.getByRole('radio', { name: 'Large', exact: true }).click();
  await properties
    .getByRole('switch', { name: 'Leading icon', exact: true })
    .click();
  await properties
    .getByRole('switch', { name: 'Rounded', exact: true })
    .click();
  await properties
    .getByRole('switch', { name: 'Disabled', exact: true })
    .click();

  const invite = playground.getByRole('button', {
    name: 'Invite teammate',
    exact: true,
  });
  await expect(invite).toBeDisabled();
  await expect(source).toContainText('<Button size="large" rounded disabled>');
  await expect(source).toContainText('Invite teammate');
  await expect(source).not.toContainText('aria-hidden');

  const frameworks = playground.getByRole('radiogroup', {
    name: 'Source framework',
  });
  await expect(source).toContainText('@revolist/ui/react');
  await frameworks.getByRole('radio', { name: 'Preact', exact: true }).click();
  await expect(source).toContainText('@revolist/ui/preact');
  await expect(source).toContainText('Invite teammate');
  await frameworks.getByRole('radio', { name: 'React', exact: true }).click();
  await expect(source).toContainText('@revolist/ui/react');

  await playground.getByRole('button', { name: 'Expand preview' }).click();
  await expect(properties).toHaveCount(0);
  await expect(invite).toBeDisabled();
  await playground.getByRole('button', { name: 'Show properties' }).click();
  await properties.getByRole('button', { name: 'Reset properties' }).click();
  await expect(add).toBeEnabled();
  await expect(source).toContainText('<Button variant="primary">');
  await expect(source).toContainText('aria-hidden="true"');
  await expect(source).not.toContainText('Invite teammate');
});

test('Segmented Switch opens from navigation and applies the disabled property', async ({
  page,
}) => {
  await page.goto('/components/button/');
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('Segmented Switch');
  const link = page
    .getByRole('navigation', { name: 'Component sections' })
    .getByRole('link', { name: 'Segmented Switch', exact: true });
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'location');
  await expect(page).toHaveURL(/\/components\/segmented-switch\/$/);

  const playground = page.getByRole('region', { name: 'Component playground' });
  const control = playground.getByRole('radiogroup', {
    name: 'View',
    exact: true,
  });
  const day = control.getByRole('radio', { name: 'Day', exact: true });
  const week = control.getByRole('radio', { name: 'Week', exact: true });
  const month = control.getByRole('radio', { name: 'Month', exact: true });
  const source = playground.getByRole('region', { name: 'Live source' });

  await expect(week).toBeChecked();
  await day.click();
  await expect(day).toBeChecked();
  await month.click();
  await expect(month).toBeChecked();
  await expect(source).toContainText('<SegmentedSwitch');
  await expect(source).not.toHaveText(/<SegmentedSwitch\s+disabled\b/);
  await playground
    .getByRole('switch', { name: 'Disabled', exact: true })
    .click();
  await expect(day).toBeDisabled();
  await expect(month).toBeDisabled();
  await expect(month).toBeChecked();
  await expect(source).toHaveText(/<SegmentedSwitch\s+disabled\b/);
});

test('Toggle Button keeps its pressed state and source across preview modes', async ({
  page,
}) => {
  await page.goto('/components/toggle-button/');
  const playground = page.getByRole('region', { name: 'Component playground' });
  const preview = playground.getByRole('radiogroup', { name: 'Preview' });
  const properties = playground.getByRole('complementary', {
    name: 'Properties',
  });
  const source = playground.getByRole('region', { name: 'Live source' });
  const context = playground.getByText('Save a report', { exact: true });

  await expect(context).toBeVisible();
  await preview
    .getByRole('radio', { name: 'Toggle Button', exact: true })
    .click();
  await expect(context).toHaveCount(0);
  await properties.getByRole('textbox', { name: 'Label' }).fill('Pin report');
  const pin = playground.getByRole('button', {
    name: 'Pin report',
    exact: true,
  });
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(
    properties.getByRole('switch', { name: 'Pressed' }),
  ).toBeChecked();
  await expect(source).toContainText('Pin report');
  await expect(source).not.toContainText('pressed={false}');

  await preview.getByRole('radio', { name: 'Workspace', exact: true }).click();
  await expect(context).toBeVisible();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await properties.getByRole('button', { name: 'Reset properties' }).click();
  await expect(
    playground.getByRole('button', { name: 'Bookmark' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(source).toContainText('pressed={false}');
  await expect(source).not.toContainText('Pin report');

  const frameworks = playground.getByRole('radiogroup', {
    name: 'Source framework',
  });
  await frameworks.getByRole('radio', { name: 'Vue', exact: true }).click();
  await expect(source).toContainText('v-model="pressed"');
  await expect(source).toContainText('const pressed = ref(false)');
  await playground.getByRole('button', { name: 'Bookmark' }).click();
  await expect(source).toContainText('const pressed = ref(true)');

  await frameworks.getByRole('radio', { name: 'Angular', exact: true }).click();
  await expect(source).toContainText('(valueChange)="pressed = $event"');
  await expect(source).toContainText('pressed: any = true');
  await playground.getByRole('button', { name: 'Bookmark' }).click();
  await expect(source).toContainText('pressed: any = false');

  await page.goto('/components/record-navigation/');
  await expect(
    playground.getByRole('radiogroup', { name: 'Source framework' }),
  ).toHaveCount(0);
  await expect(source).toContainText('@revolist/ui/native');
});

test('Bar Chart updates its June data in both preview modes and resets source', async ({
  page,
}) => {
  await page.goto('/components/bar-chart/');
  const playground = page.getByRole('region', { name: 'Component playground' });
  const preview = playground.getByRole('radiogroup', { name: 'Preview' });
  const properties = playground.getByRole('complementary', {
    name: 'Properties',
  });
  const source = playground.getByRole('region', { name: 'Live source' });
  const chart = playground.getByRole('group', {
    name: 'Monthly orders',
    exact: true,
  });
  const context = playground.getByText('Monthly order comparison', {
    exact: true,
  });

  await expect(context).toBeVisible();
  await expect(chart.getByRole('listitem')).toHaveCount(6);
  await properties
    .getByRole('button', { name: 'Increase June orders' })
    .click();
  await expect(source).toContainText('key: "Jun", value: 92');
  await preview.getByRole('radio', { name: 'Bar Chart', exact: true }).click();
  await expect(context).toHaveCount(0);
  await expect(chart.getByRole('listitem')).toHaveCount(6);
  await expect(source).toContainText('key: "Jun", value: 92');

  const grid = chart.locator('[data-part="grid"]');
  await expect(grid).toHaveCount(1);
  await properties.getByRole('switch', { name: 'Show grid' }).click();
  await expect(grid).toHaveCount(0);
  await expect(source).toContainText('showGrid={false}');
  await properties.getByRole('button', { name: 'Reset properties' }).click();
  await expect(
    properties.getByRole('switch', { name: 'Show grid' }),
  ).toBeChecked();
  await expect(source).toContainText('key: "Jun", value: 91');
  await expect(source).not.toContainText('showGrid={false}');
});

test('Record Navigation keeps native navigation and source synchronized', async ({
  page,
}) => {
  await page.goto('/components/record-navigation/');
  const playground = page.getByRole('region', { name: 'Component playground' });
  const preview = playground.getByRole('radiogroup', { name: 'Preview' });
  const properties = playground.getByRole('complementary', {
    name: 'Properties',
  });
  const source = playground.getByRole('region', { name: 'Live source' });
  const previous = playground.getByRole('button', {
    name: 'Previous warehouse',
  });
  const next = playground.getByRole('button', { name: 'Next warehouse' });

  await expect(
    playground.getByText('North warehouse', { exact: true }),
  ).toBeVisible();
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(
    playground.getByText('South warehouse', { exact: true }),
  ).toBeVisible();
  await expect(source).toContainText('let index = 1;');

  await preview.getByRole('radio', { name: 'Component', exact: true }).click();
  await expect(
    playground.getByText('South warehouse', { exact: true }),
  ).toHaveCount(0);
  await expect(playground.getByRole('group', { name: '2 of 4' })).toBeVisible();
  await properties
    .getByRole('button', { name: 'Increase Record index' })
    .click();
  await expect(playground.getByRole('group', { name: '3 of 4' })).toBeVisible();
  await expect(source).toContainText("from '@revolist/ui/native'");
  await expect(source).toContainText('let index = 2;');

  await properties.getByRole('button', { name: 'Reset properties' }).click();
  await expect(previous).toBeDisabled();
  await expect(playground.getByRole('group', { name: '1 of 4' })).toBeVisible();
  await expect(source).toContainText('let index = 0;');
});

test('source framework selection follows properties and copies the displayed source', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/components/button/');
  const playground = page.getByRole('region', { name: 'Component playground' });
  const source = playground.getByRole('region', { name: 'Live source' });
  const frameworks = playground.getByRole('radiogroup', {
    name: 'Source framework',
  });
  const label = playground.getByRole('textbox', { name: 'Label' });
  await label.fill('<Invite & {{team}}>');
  await frameworks.getByRole('radio', { name: 'Vue', exact: true }).click();
  await expect(source).toContainText('@revolist/ui/vue');
  await expect(source).toContainText('&lt;Invite &amp;');
  await expect(source).toContainText('aria-hidden="true"');
  await playground.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(
    playground.getByRole('button', { name: 'Copied' }),
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await source.innerText(),
  );
  await frameworks.getByRole('radio', { name: 'Angular', exact: true }).click();
  await expect(source).toContainText('@revolist/ui/angular');
  await expect(source).toContainText('rv-button');
  await expect(source).toContainText('&lt;Invite &amp;');
  await expect(
    playground.getByRole('button', { name: 'Copy', exact: true }),
  ).toBeVisible();
});

test('framework source supports a non-button and toaster', async ({ page }) => {
  await page.goto('/components/alert/');
  const playground = page.getByRole('region', { name: 'Component playground' });
  const frameworks = playground.getByRole('radiogroup', {
    name: 'Source framework',
  });
  const source = playground.getByRole('region', { name: 'Live source' });
  await frameworks.getByRole('radio', { name: 'Vue', exact: true }).click();
  await expect(source).toContainText('<Alert');
  await frameworks.getByRole('radio', { name: 'Angular', exact: true }).click();
  await expect(source).toContainText('rv-alert');

  await page.goto('/components/toaster/');
  await playground
    .getByRole('textbox', { name: 'Title' })
    .fill('</script>${test}');
  await frameworks.getByRole('radio', { name: 'Vue', exact: true }).click();
  await expect(source).toContainText('\\u003c/script>');
  await expect(source).toContainText('createToaster');
  await frameworks.getByRole('radio', { name: 'Angular', exact: true }).click();
  await expect(source).toContainText('@revolist/ui/angular/toaster');
  await expect(source).toContainText('\\u003c/script>');
});
