import { chooseOption } from './choose-option';
import { expect, test } from '@playwright/test';
for (const framework of ['Vue', 'React', 'Angular', 'Svelte']) {
  test(`${framework} connector SVG slots follow context, theme and lifecycle`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/#components');
    const marker = page.locator(`[data-${framework.toLowerCase()}-connector]`);
    await expect(marker).toHaveCount(1);
    await expect(marker).toHaveAttribute(
      `data-${framework.toLowerCase()}-connector`,
      'a',
    );
    await expect(marker).toHaveAttribute('data-index', '0');
    await expect(marker.locator('path')).toHaveCSS('fill', 'rgb(124, 58, 237)');
    await page
      .getByRole('button', { name: `Reorder ${framework} steps` })
      .click();
    await expect(marker).toHaveCount(1);
    await expect(marker).toHaveAttribute(
      `data-${framework.toLowerCase()}-connector`,
      'b',
    );
    await expect(marker).toHaveAttribute('data-index', '0');
    await expect(marker.locator('path')).toHaveCSS('fill', 'rgb(124, 58, 237)');
    await page
      .getByRole('button', { name: `Toggle ${framework} connector` })
      .click();
    await expect(marker).toHaveCount(0);
    await page
      .getByRole('button', { name: `Toggle ${framework} connector` })
      .click();
    await expect(marker).toHaveAttribute(
      `data-${framework.toLowerCase()}-connector`,
      'b',
    );
    expect(errors).toEqual([]);
  });
}
for (const framework of ['Vue', 'React', 'Angular', 'Svelte']) {
  test(`${framework} scoped step details remain interactive`, async ({
    page,
  }) => {
    await page.goto('/#components');
    await page.getByRole('button', { name: `${framework} details a` }).click();
    await expect(
      page.locator(
        framework === 'Vue'
          ? '#status'
          : `[data-${framework.toLowerCase()}-value]`,
      ),
    ).toHaveText('b');
  });
}

test('React timeline timestamp retains its state when layout changes', async ({
  page,
}) => {
  await page.goto('/#components');
  const timestamp = page.getByRole('textbox', {
    name: 'React timeline timestamp',
  });
  await timestamp.fill('Draft');
  await page
    .getByRole('button', { name: 'Toggle React timeline layout' })
    .click();
  await expect(timestamp).toHaveValue('Draft');
});

test('Vue slots preserve class-backed choice data and callbacks', async ({
  page,
}) => {
  await page.goto('/#components');
  await page
    .getByRole('group', { name: 'Class choice' })
    .getByRole('button', { name: 'Class option' })
    .click();
  await expect(page.locator('[data-vue-class-choice]')).toHaveText('class-a');
});

test('named Svelte calendar accepts and renders its scoped day slot', async ({
  page,
}) => {
  await page.goto('/#components');
  await page.getByRole('button', { name: 'Show Svelte picker' }).click();
  await expect(
    page.locator('[data-svelte-picker-day="2026-10-15"]'),
  ).toBeVisible();
});

for (const framework of ['Vue', 'React', 'Angular', 'Svelte']) {
  test(`${framework} navigator renders scoped calendar content`, async ({
    page,
  }) => {
    await page.goto('/#components');
    await page
      .getByRole('button', { name: `Open ${framework} navigator` })
      .click();
    await expect(
      page.locator(
        `[data-${framework.toLowerCase()}-navigator-day="2026-10-10"]`,
      ),
    ).toBeVisible();
    await expect(
      page.locator(`[data-${framework.toLowerCase()}-navigator-footer]`),
    ).toHaveText(`${framework} footer`);
  });
}

for (const framework of ['Vue', 'React', 'Angular', 'Svelte']) {
  test(`${framework} step slots retain framework state on reorder`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/#components');
    const progress = page.getByRole('progressbar', {
      name: `${framework} progress`,
    });
    await expect(progress).toBeVisible();
    await expect(progress.locator('..').locator('..')).toHaveAttribute(
      'data-appearance',
      'cards',
    );
    await expect(
      page.locator(`[data-${framework.toLowerCase()}-step-icon]`),
    ).toHaveCount(2);
    const draft = page.getByRole('textbox', {
      name: `${framework} a step draft`,
    });
    await draft.fill('A draft');
    await page
      .getByRole('button', { name: `Reorder ${framework} steps` })
      .click();
    await expect(draft).toHaveValue('A draft');
    expect(errors).toEqual([]);
  });
}

test('Vue and Angular render nested metric icons in their own frameworks', async ({
  page,
}) => {
  await page.goto('/#components');
  await expect(page.locator('[data-vue-metric-icon]')).toHaveText('Vue icon');
  await expect(page.locator('[data-angular-metric-icon]')).toHaveText(
    'Angular icon',
  );
});

for (const framework of ['vue', 'react', 'angular']) {
  test(`${framework} scoped segmented content updates on selection`, async ({
    page,
  }) => {
    await page.goto('/#components');
    const options = page.locator(`[data-${framework}-segment]`);
    await expect(options).toHaveCount(2);
    await expect(options.nth(0)).toHaveText('Alpha:true');
    await options.nth(1).click();
    await expect(options.nth(1)).toHaveText('Beta:true');
  });
}

test('React can spread custom date trigger props including children', async ({
  page,
}) => {
  await page.goto('/');
  const trigger = page.getByRole('button', {
    name: 'Choose React custom date',
  });
  await expect(trigger).toHaveText('2024-03-01');
  await trigger.click();
  await page
    .getByRole('dialog', { name: 'React custom date' })
    .locator('[data-calendar-date="2024-03-02"]')
    .click();
  await expect(trigger).toHaveText('2024-03-02');
  await expect(trigger).toBeFocused();
});

test('Vue bare date-picker boolean attributes enable clear and disabled-interior checks', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Clear date', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Vue clearable date' }),
  ).toHaveValue('');
  await page
    .getByRole('button', { name: 'Choose Vue restricted range' })
    .click();
  const popup = page.getByRole('dialog', { name: 'Vue restricted range' });
  await popup.locator('[data-calendar-date="2024-03-02"]').click();
  await popup.locator('[data-calendar-date="2024-03-04"]').click();
  await expect(popup).toBeVisible();
  await expect(
    page.getByRole('textbox', { name: 'From', exact: true }),
  ).toHaveValue('');
});

test('Vue controls preserve keyboard selection, dialog slots and overlay cleanup', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#components');
  const dropdown = page.getByRole('combobox', { name: 'Status', exact: true });
  await dropdown.focus();
  await dropdown.press('ArrowDown');
  await expect(
    page.getByRole('listbox').getByRole('option', { name: 'Beta' }),
  ).toBeVisible();
  await page.getByRole('listbox').getByRole('option', { name: 'Beta' }).click();
  await expect(page.locator('#status')).toHaveText('b');
  await chooseOption(
    page.getByRole('combobox', { name: 'Secondary status', exact: true }),
    'Alpha',
  );
  await expect(page.locator('#status')).toHaveText('a');
  await page.getByRole('button', { name: 'Open editor' }).click();
  await expect(page.getByRole('dialog', { name: 'Editor' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Dialog name' }).fill('A Vue slot');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Choose date', exact: true }).click();
  const datePopup = page.getByRole('dialog', { name: 'Date', exact: true });
  await expect(
    datePopup.getByRole('grid', { name: 'October 2026 Calendar' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Toggle components' }).click();
  await expect(datePopup).toHaveCount(0);
  await expect(page.getByRole('listbox')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const framework of ['React', 'Angular', 'Svelte']) {
  test(`${framework} controls bridge custom content and dispose overlays`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/#components');
    const section = page.getByRole('region', { name: `${framework} adapters` });
    const dropdown = section.getByRole('combobox', {
      name: `${framework} status`,
      exact: true,
    });
    await dropdown.focus();
    await dropdown.press('ArrowDown');
    await page
      .getByRole('listbox')
      .getByRole('option', { name: 'Beta' })
      .click();
    await expect(section.locator('output').first()).toHaveText('b');
    if (framework !== 'Angular') {
      await chooseOption(
        section.getByLabel(`${framework} secondary status`),
        'Alpha',
      );
      await expect(section.locator('output').first()).toHaveText('a');
    }
    await section
      .getByRole('button', { name: `Open ${framework} editor` })
      .click();
    const dialog = page.getByRole('dialog', { name: `${framework} editor` });
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole('textbox', { name: `${framework} dialog name` })
      .fill('Framework content');
    await dialog.getByRole('button', { name: `Done ${framework}` }).click();
    await expect(dialog).toHaveCount(0);
    await dropdown.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await section
      .getByRole('button', { name: `Toggle ${framework}`, exact: true })
      .click();
    await expect(page.getByRole('listbox')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('Vue prop updates retain slot drafts and focus', async ({ page }) => {
  await page.goto('/#components');
  const draft = page.getByRole('textbox', { name: 'Vue slot draft' });
  await draft.focus();
  await draft.pressSequentially('Keep this draft');
  await expect(draft).toHaveValue('Keep this draft');
  await expect(draft).toBeFocused();
});

for (const framework of ['Vue', 'React', 'Angular', 'Svelte']) {
  test(`${framework} tooltip describes its framework-owned keyboard trigger`, async ({
    page,
  }) => {
    await page.goto('/#components');
    const trigger = page.getByRole('button', {
      name: `${framework} help`,
      exact: true,
    });
    await trigger.scrollIntoViewIfNeeded();
    await trigger.focus();
    const tooltip = page.getByRole('tooltip', {
      name: `${framework} tooltip details`,
    });
    await expect(tooltip).toBeVisible();
    await expect(tooltip.locator('strong')).toHaveText(
      `${framework} tooltip details`,
    );
    await expect(trigger).toHaveAttribute(
      'aria-describedby',
      (await tooltip.getAttribute('id')) as string,
    );
    await trigger.press('Tab');
    await expect(tooltip).toHaveCount(0);
    await expect(trigger).not.toHaveAttribute('aria-describedby');
  });
}

test('Angular prop updates retain slot input drafts and focus', async ({
  page,
}) => {
  await page.goto('/#components');
  const draft = page.getByRole('textbox', { name: 'Angular slot draft' });
  await draft.focus();
  await draft.pressSequentially('Keep this draft');
  await expect(draft).toHaveValue('Keep this draft');
  await expect(draft).toBeFocused();
});
for (const framework of ['Angular', 'Svelte']) {
  test(`${framework} search input forwards its primary model callback`, async ({
    page,
  }) => {
    await page.goto('/#components');
    const query = page.getByRole('searchbox', {
      name: `${framework} search query`,
    });
    await query.fill('Find records');
    await expect(
      page.locator(`[data-${framework.toLowerCase()}-search]`),
    ).toHaveText('Find records');
    await page
      .getByRole('button', { name: `Clear ${framework} search` })
      .click();
    await expect(query).toHaveValue('');
  });
}

test('React configurator content props render and dispatch React events', async ({
  page,
}) => {
  await page.goto('/#components');
  const section = page.getByRole('region', { name: 'React adapters' });
  await expect(
    section.getByText('React configurator heading', { exact: true }),
  ).toBeVisible();
  await expect(
    section.getByText('No React fields', { exact: true }),
  ).toBeVisible();
  await section
    .getByRole('button', { name: 'Add React field', exact: true })
    .click();
  await expect(section.locator('[data-react-value]')).toHaveText('b');
});

test('Vue conditional slots appear and disappear without attribute changes', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#components');
  const action = page.getByRole('button', {
    name: 'Conditional Vue action',
    exact: true,
  });
  await expect(action).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Toggle Vue content', exact: true })
    .click();
  await action.click();
  await expect(page.locator('[data-vue-slot-clicks]')).toHaveText('1');
  await page
    .getByRole('button', { name: 'Toggle Vue content', exact: true })
    .click();
  await expect(action).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Toggle Vue footer', exact: true })
    .click();
  await page.getByRole('button', { name: 'Open editor', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Editor', exact: true });
  await expect(
    dialog.getByRole('button', { name: 'Done', exact: true }),
  ).toHaveCount(0);
  await dialog
    .getByRole('textbox', { name: 'Dialog name' })
    .fill('Still mounted');
  // The external toggle is blocked by the modal; close before restoring it.
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await page
    .getByRole('button', { name: 'Toggle Vue footer', exact: true })
    .click();
  await page.getByRole('button', { name: 'Open editor', exact: true }).click();
  await expect(
    dialog.getByRole('button', { name: 'Done', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('Vue popover supports independent and reactive dismissal policies', async ({
  page,
}) => {
  await page.goto('/#components');
  const trigger = page.getByRole('button', {
    name: 'Toggle Vue popover',
    exact: true,
  });
  const popup = page.getByRole('dialog', { name: 'Vue popover', exact: true });
  const close = popup.getByRole('button', { name: 'Close Vue popover' });
  const outside = page.getByRole('checkbox', {
    name: 'Close popover on outside',
  });
  const escape = page.getByRole('checkbox', {
    name: 'Close popover on Escape',
  });
  await outside.uncheck();
  await escape.uncheck();
  await trigger.click();
  await expect(popup).toBeVisible();
  await close.focus();
  await page.keyboard.press('Escape');
  await expect(popup).toBeVisible();
  await page.locator('#status').click();
  await expect(popup).toBeVisible();
  // Updating the policy while open must take effect without invoking onClose.
  await escape.check();
  await expect(popup).toBeVisible();
  await close.focus();
  await page.keyboard.press('Escape');
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(popup).toBeVisible();
  await escape.uncheck();
  await outside.check();
  await expect(popup).toBeVisible();
  await close.focus();
  await page.keyboard.press('Escape');
  await expect(popup).toBeVisible();
  await page.locator('#status').click();
  await expect(popup).toBeHidden();
  await outside.uncheck();
  await trigger.click();
  await close.click();
  await expect(popup).toBeHidden();
});

test('Vue popover retains input focus and selection when dismissal policy changes', async ({
  page,
}) => {
  await page.goto('/#components');
  await page
    .getByRole('button', { name: 'Toggle Vue popover', exact: true })
    .click();
  const draft = page.getByRole('textbox', {
    name: 'Popover draft',
    exact: true,
  });
  await draft.fill('draft');
  await expect(
    page.getByRole('checkbox', { name: 'Close popover on outside' }),
  ).not.toBeChecked();
  await expect(
    page.getByRole('checkbox', { name: 'Close popover on Escape' }),
  ).not.toBeChecked();
  await expect(draft).toBeFocused();
  await draft.press('ArrowLeft');
  await page.keyboard.type('!');
  await expect(draft).toHaveValue('draf!t');
  await page.keyboard.press('Escape');
  await expect(draft).toBeFocused();
  await expect(draft).toBeVisible();
});

test('React and Vue share JSON theme styles and allow explicit behavior overrides', async ({
  page,
}) => {
  await page.goto('/#components');
  for (const name of ['Vue shared theme', 'React shared theme']) {
    const control = page.getByRole('switch', { name });
    await expect(control).toBeEnabled();
    await expect(control).toHaveClass(/shared-browser-switch/);
    await expect(control.locator('[data-part="thumb"]')).toHaveCSS(
      'background-color',
      'rgb(255, 0, 0)',
    );
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await control.click();
    await expect(control).toHaveAttribute('aria-checked', 'false');
  }
});

for (const framework of ['vue', 'react', 'angular', 'svelte']) {
  test(`${framework} reports selection immediately and motion separately`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/#components');
    const beta =
      framework === 'svelte'
        ? page
            .getByRole('tablist', { name: 'Svelte motion' })
            .getByRole('tab', { name: 'Beta' })
        : page
            .locator(`[data-${framework}-segment]`)
            .nth(1)
            .locator('xpath=ancestor::button');
    const status = page.locator(`[data-${framework}-motion]`);
    await beta.click();
    await expect(beta).toHaveAttribute('aria-selected', 'true');
    await expect(status).toHaveText('');
    await expect(status).toHaveText('b');
  });
}

test('React Stepper, Switch and Calendar report changes before animation completion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#components');
  const nav = page.getByRole('navigation', { name: 'React timing steps' });
  const second = nav.getByRole('button', { name: /Second/ });
  const stepEnd = page.locator('[data-react-step-end]');
  await second.click();
  await expect(second).toHaveAttribute('aria-current', 'step');
  await expect(stepEnd).toHaveText('');
  await expect(stepEnd).toHaveText('1');
  const toggle = page.getByRole('switch', { name: 'React timing switch' });
  const switchEnd = page.locator('[data-react-switch-end]');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(switchEnd).toHaveText('');
  await expect(switchEnd).toHaveText('true');
  const calendar = page
    .getByRole('region', { name: 'React adapters' })
    .locator('.revo-calendar')
    .last();
  const day = calendar.locator(
    '[data-calendar-date="2026-10-11"]:not([aria-hidden])',
  );
  const calendarEnd = page.locator('[data-react-calendar-end]');
  await day.click();
  await expect(day).toHaveAttribute('aria-selected', 'true');
  await expect(calendarEnd).toHaveText('');
  await expect(calendarEnd).toHaveText('2026-10-11');
});

test('named Angular adapter emits selectionAnimationEnd after the immediate valueChange', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#components');
  const tab = page
    .getByRole('tablist', { name: 'Angular named motion' })
    .getByRole('tab', { name: 'Beta' });
  const status = page.locator('[data-angular-named-motion]');
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(status).toHaveText('');
  await expect(status).toHaveText('b');
});

test('reduced motion commits immediately without an animation-complete notification', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#components');
  const tab = page
    .getByRole('tablist', { name: 'Svelte motion' })
    .getByRole('tab', { name: 'Beta' });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-svelte-motion]')).toHaveText('');
  await expect(
    page
      .getByRole('tablist', { name: 'Svelte motion' })
      .locator('.rv-segmented-switch-indicator'),
  ).toHaveCount(0);
});

test('widget grid slots preserve local state through reorder and resize', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/grid.html');
  for (const framework of ['react', 'vue', 'svelte', 'angular']) {
    const host = page.locator('#' + framework);
    const item = host.locator('article').filter({ hasText: 'Income' });
    const move = item.getByText('Income');
    await item.getByLabel('Note').fill(framework);
    await move.press('ArrowRight');
    await expect(item).toHaveCSS('grid-column-start', '5');
    await expect(item.getByLabel('Note')).toHaveValue(framework);
    await item.getByText('Resize').press('ArrowDown');
    await expect(item).toHaveCSS('grid-row-end', 'span 3');
    await expect(item.getByLabel('Note')).toHaveValue(framework);
  }
  expect(errors).toEqual([]);
});
