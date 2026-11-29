import { expect, test } from '@playwright/test';
test('basic stepper examples provide interactive content and copyable code', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const titles = [
    'Basic numbered steps',
    'Completed steps',
    'Loading current step',
    'Steps with icons and status',
    'Steps with descriptions',
    'Progress with titles',
    'Content for each step',
    'Vertical steps with descriptions',
  ];
  for (const title of titles) {
    const example = page.locator(
      `#example-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    );
    await expect(
      example.getByRole('navigation', { name: title }),
    ).toBeVisible();
    await expect(
      example.getByRole('button', { name: 'View code' }),
    ).toBeVisible();
  }
  const content = page.locator('#example-content-for-each-step');
  await content.getByRole('button', { name: /Preferences/ }).click();
  await expect(
    content.getByText('Choose your notification preferences.', { exact: true }),
  ).toBeVisible();
  await content.getByRole('button', { name: 'View code' }).click();
  await expect(content.locator('code').first()).toContainText(
    'notification preferences',
  );
  const loading = page.getByRole('navigation', {
    name: 'Loading current step',
  });
  await expect(
    loading.getByRole('button', { name: /Save.*Saving changes/ }),
  ).toHaveAttribute('aria-current', 'step');
  await expect(loading.locator('[data-loading]')).toBeVisible();
});
test('inline titles stay beside indicators and support keyboard selection', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Inline step titles' });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const first = nav.getByRole('button', { name: /Details/ });
    const marker = await first.locator('[data-part="indicator"]').boundingBox();
    const title = await first.locator('[data-part="title"]').boundingBox();
    expect(title!.x).toBeGreaterThan(marker!.x + marker!.width);
    expect(
      Math.abs(title!.y + title!.height / 2 - marker!.y - marker!.height / 2),
    ).toBeLessThan(2);
  }
  const first = nav.getByRole('button', { name: /Details/ });
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(nav.getByRole('button', { name: /Review/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(
    page.getByText('Review your information.', { exact: true }),
  ).toBeVisible();
});
test('delivery address stops expose arrival times without changing progress', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Delivery address stops' });
  const stops = nav.locator('[data-part="step"]');
  await expect(stops).toHaveCount(5);
  await expect(stops.nth(2)).toHaveAttribute('data-state', 'current');
  await nav
    .getByRole('button', { name: 'Arrival time for 48 Pine Avenue' })
    .focus();
  await expect(page.getByRole('tooltip')).toHaveText('Arrival 10:30');
  await expect(stops.nth(2)).toHaveAttribute('data-state', 'current');
});
test('order tracking shows the transit stage and navigates through delivery', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Order tracking stages' });
  const items = nav.locator('[data-part="step"]');
  await expect(items).toHaveCount(6);
  await expect(nav.getByRole('button', { name: /In transit/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(items.nth(3).locator('[data-part="indicator"] svg')).toHaveCount(
    1,
  );
  const legColor = (index: number) =>
    items
      .nth(index)
      .evaluate((element) => getComputedStyle(element, '::after').color);
  expect(await legColor(1)).not.toBe(await legColor(4));
  await nav.getByRole('button', { name: /Delivered/ }).click();
  await expect(
    page.getByText('Your order has been delivered.', { exact: true }),
  ).toBeVisible();
});
test('phase track highlights only the current segment and separates translated headings', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', {
    name: 'Refund resolution phases',
  });
  const items = nav.locator('[data-part="step"]');
  const beforeColor = (index: number) =>
    items
      .nth(index)
      .evaluate(
        (element) => getComputedStyle(element, '::before').backgroundColor,
      );
  await expect(items.nth(1)).toHaveAttribute('data-state', 'current');
  expect(await beforeColor(1)).not.toBe(await beforeColor(0));
  expect(
    await items
      .first()
      .locator('[data-part="leading"]')
      .evaluate((element) => getComputedStyle(element, '::after').content),
  ).toBe('"/"');
  await nav.getByRole('button', { name: /Phase 4.*Refund/ }).click();
  await expect(items.nth(3)).toHaveAttribute('data-state', 'current');
  expect(await beforeColor(3)).not.toBe(await beforeColor(1));
  await expect(
    page.getByText('Return the payment to the customer.', { exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await nav
    .locator('..')
    .evaluate((element) => element.setAttribute('dir', 'rtl'));
  const first = nav.getByRole('button', { name: /Phase 1.*Request/ });
  await first.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(
    nav.getByRole('button', { name: /Phase 2.*Review/ }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(items.nth(1)).toHaveAttribute('data-state', 'current');
});
test('delivery metadata and tooltip can be used without changing the current step', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Delivery run details' });
  const current = nav.getByRole('button', { name: /North depot/ });
  await expect(current).toHaveAttribute('aria-current', 'step');
  await expect(nav.getByText('Vehicle charge')).toBeVisible();
  const details = nav.getByRole('button', { name: 'Arrival details' });
  await details.focus();
  await expect(page.getByRole('tooltip')).toHaveText(
    'Arrival estimated at 10:30',
  );
  await expect(current).toHaveAttribute('aria-current', 'step');
});
test('automatic orientation follows its own container width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/components/stepper/');
  const list = page
    .getByRole('navigation', { name: 'Setup', exact: true })
    .locator('[data-part="list"]');
  await expect(list).toHaveCSS('flex-direction', 'row');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(list).toHaveCSS('flex-direction', 'column');
  const current = list.getByRole('button', { name: /Review/ });
  await current.focus();
  await page.keyboard.press('ArrowDown');
  await expect(list.getByRole('button', { name: /Finish/ })).toBeFocused();
});
test('chevron variants and icon tiles retain stage interaction', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const outlined = page.getByRole('navigation', { name: 'Outlined proposal' });
  await expect(outlined.locator('..')).toHaveAttribute(
    'data-chevron-style',
    'outline',
  );
  await outlined.getByRole('button', { name: /Approve/ }).click();
  await expect(
    page.getByText('Approve the proposal.', { exact: true }),
  ).toBeVisible();
  const minimal = page.getByRole('navigation', { name: 'Contract stages' });
  await expect(minimal.locator('..')).toHaveAttribute(
    'data-chevron-style',
    'minimal',
  );
  const tiles = page.getByRole('navigation', { name: 'Incident icon tiles' });
  const indicator = tiles
    .getByRole('button', { name: /Respond/ })
    .locator('[data-part="indicator"]');
  await expect(indicator).not.toHaveCSS('border-radius', '50%');
  await tiles.getByRole('button', { name: /Recover/ }).click();
  await expect(
    page.getByText('Restore the service.', { exact: true }),
  ).toBeVisible();
});
test('icon tiles keep accessible names when their labels collapse', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/stepper/');
  const tiles = page.getByRole('navigation', { name: 'Incident icon tiles' });
  const recover = tiles.getByRole('button', { name: /Recover/ });
  await expect(recover.locator('[data-part="step-label"]')).toHaveCSS(
    'clip-path',
    'inset(50%)',
  );
  await recover.click();
  await expect(
    page.getByText('Restore the service.', { exact: true }),
  ).toBeVisible();
});
test('timeline timestamps stay with their corresponding cards', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/components/activity-timeline/');
  for (const name of ['Horizontal milestones', 'Alternating milestones']) {
    const entries = page
      .getByRole('list', { name, exact: true })
      .locator(':scope > li');
    for (let index = 0; index < 2; index++) {
      const entry = entries.nth(index);
      const date = await entry
        .locator('[data-part="leading-time"]')
        .boundingBox();
      const card = await entry
        .locator('.rv-activity-message-card')
        .boundingBox();
      expect(date!.x).toBeGreaterThanOrEqual(card!.x - 1);
      expect(date!.x + date!.width).toBeLessThanOrEqual(
        card!.x + card!.width + 1,
      );
      expect(date!.y).toBeGreaterThanOrEqual(card!.y - 1);
    }
  }
});
test('rollback cards wrap and still switch panels on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Rollback steps' });
  const cards = nav.locator(':scope > ol > li');
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  const third = await cards.nth(2).boundingBox();
  expect(second!.x).toBeGreaterThan(first!.x);
  expect(third!.y).toBeGreaterThan(first!.y);
  await nav.getByRole('button', { name: 'Restore' }).click();
  await expect(
    page.getByText('Restore the last healthy release.', { exact: true }),
  ).toBeVisible();
});
test('proposal loading remains navigable and follows the selected stage', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Proposal approval' });
  const review = nav.getByRole('button', { name: /Review.*Reviewing/ });
  await expect(review.locator('[data-loading]')).toBeVisible();
  const pricing = nav.getByRole('button', { name: 'Pricing' });
  await pricing.click();
  await expect(
    nav
      .getByRole('button', { name: /Pricing.*Reviewing/ })
      .locator('[data-loading]'),
  ).toBeVisible();
  await expect(
    page.getByText('Confirm the commercial terms.', { exact: true }),
  ).toBeVisible();
});
test('incident status list navigates without presenting its active marker as a busy state', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Incident status list' });
  const active = nav.getByRole('button', { name: /Mitigate/ });
  await expect(active.locator('.rv-stepper-spinner')).toBeVisible();
  await expect(nav.locator('..')).not.toHaveAttribute('aria-busy', 'true');
  const pending = nav.getByRole('button', { name: /Recover/ });
  await expect(pending.locator('[data-part="indicator"]')).toHaveCSS(
    'border-top-style',
    'dashed',
  );
  await pending.click();
  await expect(
    page.getByText('Restore normal service after the mitigation.', {
      exact: true,
    }),
  ).toBeVisible();
});
test('workflow and timeline examples expose their usage code', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const workflow = page.locator('#example-workflow-dots');
  await expect(
    workflow.getByRole('button', { name: 'View code' }),
  ).toBeVisible();
  await workflow.getByRole('button', { name: 'View code' }).click();
  await expect(workflow.locator('code').first()).toContainText('Stepper');
  await page.goto('/components/activity-timeline/');
  const timeline = page.locator('#example-horizontal-leading-labels');
  await expect(
    timeline.getByRole('button', { name: 'View code' }),
  ).toBeVisible();
  await timeline.getByRole('button', { name: 'View code' }).click();
  await expect(timeline.locator('code').first()).toContainText(
    'ActivityTimeline',
  );
});
test('shipment checkpoints show leading times above the track', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Shipment checkpoints' });
  const loading = nav.getByRole('button', { name: /08:15.*Loading/ });
  const time = await loading.locator('[data-part="leading"]').boundingBox();
  const marker = await loading.locator('[data-part="indicator"]').boundingBox();
  expect(time!.y + time!.height).toBeLessThanOrEqual(marker!.y);
  const leg = nav.locator('[data-part="connector-marker"]');
  await expect(leg.locator('svg')).toHaveCount(1);
  await expect(leg).toHaveAttribute('aria-hidden', 'true');
  await nav.getByRole('button', { name: /ETA 14:00.*Local depot/ }).click();
  await expect(
    page.getByText('The local depot will receive the shipment.', {
      exact: true,
    }),
  ).toBeVisible();
});
test('compact dots retain accessible step names and switch panels', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const example = page.locator('#example-compact-workspace-setup');
  const nav = example.getByRole('navigation', {
    name: 'Compact workspace setup',
  });
  const profile = nav.getByRole('button', { name: 'Profile' });
  const workspace = nav.getByRole('button', { name: 'Workspace' });
  await expect(profile).toHaveAttribute('aria-current', 'step');
  await profile.focus();
  await page.keyboard.press('ArrowRight');
  await expect(workspace).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(workspace).toHaveAttribute('aria-current', 'step');
  await expect(
    example.getByText('Name the workspace for your team.', { exact: true }),
  ).toBeVisible();
});
test('billing segments show distinct accents and switch the active panel', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Billing setup' });
  const company = nav.getByRole('button', { name: /Company/ });
  const address = nav.getByRole('button', { name: /Address/ });
  const colors = await Promise.all(
    [company, address].map((item) =>
      item.evaluate((node) => getComputedStyle(node).borderBottomColor),
    ),
  );
  expect(colors[0]).not.toEqual(colors[1]);
  await expect(company).toHaveCSS('border-bottom-width', '4px');
  const paymentNav = page.getByRole('navigation', { name: 'Payment method' });
  await expect(
    paymentNav.getByRole('button', { name: 'Card number' }),
  ).toHaveCSS('border-top-width', '4px');
  await nav.getByRole('button', { name: /Payment/ }).click();
  await expect(
    page.getByText('Choose a payment method.', { exact: true }),
  ).toBeVisible();
  await expect(nav.getByRole('button', { name: /Payment/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
});
test('review examples navigate checks and disclose purchase order details', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const review = page.locator('#example-security-review-checklist');
  await expect(
    review.getByText('Check 1 of 29: Authentication: Policy'),
  ).toBeVisible();
  await review.getByRole('button', { name: 'Next check' }).click();
  await expect(
    review.getByText('Check 2 of 29: Authentication: Evidence'),
  ).toBeVisible();
  await review.getByRole('button', { name: 'Previous check' }).click();
  await expect(
    review.getByText('Check 1 of 29: Authentication: Policy'),
  ).toBeVisible();
  const tree = review.getByRole('tree', { name: 'Security review checks' });
  await expect(tree).toBeVisible();
  await tree
    .getByRole('treeitem', { name: 'Authentication: Evidence' })
    .click();
  await expect(
    review.getByText('Check 2 of 29: Authentication: Evidence'),
  ).toBeVisible();
  const orders = page.getByRole('navigation', { name: 'Purchase orders' });
  await orders.getByRole('button', { name: /Purchase order 3/ }).click();
  await expect(
    orders.locator('[data-part="panel"]:visible').getByText('Invoice: pending'),
  ).toBeVisible();
});
test('long delivery routes scroll and retain keyboard navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Long-distance delivery' });
  await expect(nav.locator('..')).toHaveAttribute('data-connector', 'dashed');
  const start = nav.getByRole('button', { name: /Memphis/ });
  const destination = nav.getByRole('button', { name: /Los Angeles/ });
  await expect(
    nav
      .locator('[data-part="step"]')
      .nth(1)
      .locator('[data-part="connector-marker"] svg'),
  ).toHaveCount(1);
  expect(
    await nav.evaluate((node) => node.scrollWidth > node.clientWidth),
  ).toBe(true);
  await start.focus();
  await page.keyboard.press('End');
  await expect(destination).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(destination).toHaveAttribute('aria-current', 'step');
});
test('onboarding, freight and processing examples present distinct workflow states', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const onboarding = page.getByRole('navigation', { name: 'Onboarding' });
  const progress = page.getByRole('progressbar', {
    name: 'Onboarding progress',
  });
  const progressSegments = onboarding
    .locator('..')
    .locator('[data-part="progress-segments"]');
  await expect(
    progressSegments.locator('.rv-stepper-progress-segment-list > span'),
  ).toHaveCount(5);
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await onboarding.getByRole('button', { name: /Goals/ }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '2');
  await expect(progressSegments).toContainText('2/5');
  await expect(
    page.getByText('Choose your first goal.', { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Freight route', exact: true })
      .getByText('ETA 18 Jun'),
  ).toBeVisible();
  const freight = page.getByRole('navigation', {
    name: 'Freight route',
    exact: true,
  });
  await expect(freight.locator('[data-part="step"]')).toHaveCount(5);
  await expect(
    freight.locator('[data-part="connector-marker"] svg'),
  ).toHaveCount(1);
  await freight.getByText('Route details').click();
  await expect(
    freight.getByText('Carrier: Northstar · Voyage 42', { exact: true }),
  ).toBeVisible();
  const publishing = page.getByRole('navigation', {
    name: 'Publish application',
  });
  await expect(publishing.locator('[data-loading]')).toBeVisible();
});
test('shows route status and explicit non-linear completion', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const route = page.getByRole('navigation', { name: 'Delivery route' });
  await expect(route.getByText('On time · ETA 14:00')).toBeVisible();
  const review = page.getByRole('navigation', { name: 'Review checks' });
  await expect(
    review.getByRole('button', { name: /Legal/ }).locator('..'),
  ).toHaveAttribute('data-state', 'complete');
  await expect(
    review.getByRole('button', { name: /Scope/ }).locator('..'),
  ).toHaveAttribute('data-state', 'upcoming');
});
test('nested workflow navigation advances across phases', async ({ page }) => {
  await page.goto('/components/stepper/');
  const example = page.locator('#example-nested-phase-tasks');
  await expect(example.getByText('Task 1 of 17: Confirm scope')).toBeVisible();
  for (let index = 0; index < 3; index++)
    await example.getByRole('button', { name: 'Next task' }).click();
  await expect(example.getByText('Task 4 of 17: Check budget')).toBeVisible();
  await expect(
    example.getByRole('navigation', { name: 'Review tasks' }),
  ).toBeVisible();
  await example.getByRole('button', { name: 'Previous task' }).click();
  await expect(
    example.getByText('Task 3 of 17: Collect requirements'),
  ).toBeVisible();
});
test('expandable phases follow the active task and allow inspection', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const example = page.locator('#example-expandable-phase-tasks');
  const phases = example.getByRole('navigation', {
    name: 'Expandable launch phases',
  });
  const prepare = phases.getByRole('button', { name: /Prepare/ });
  const review = phases.getByRole('button', { name: /Review/ }).first();
  await expect(prepare).toHaveAttribute('aria-expanded', 'true');
  for (let index = 0; index < 3; index++)
    await example.getByRole('button', { name: 'Next task' }).click();
  await expect(review).toHaveAttribute('aria-expanded', 'true');
  await expect(prepare).toHaveAttribute('aria-expanded', 'false');
  await expect(example.getByText('Task 4 of 17: Check budget')).toBeVisible();
  await prepare.click();
  await expect(prepare).toHaveAttribute('aria-expanded', 'true');
  await expect(example.getByText('Task 4 of 17: Check budget')).toBeVisible();
});
test('workflow presentations retain interaction', async ({ page }) => {
  await page.goto('/components/stepper/');
  for (const appearance of [
    'dots',
    'segments',
    'chevrons',
    'cards',
    'breadcrumb',
    'rail',
  ]) {
    const root = page.locator(`#example-workflow-${appearance} .rv-stepper`);
    await expect(root).toBeVisible();
    await root.getByRole('button', { name: /Finish/ }).click();
    await expect(root.getByText('Ready to publish.')).toBeVisible();
    await expect(root.getByRole('button', { name: /Finish/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
  }
});

test('timeline layouts display milestones and expandable logs', async ({
  page,
}) => {
  await page.goto('/components/activity-timeline/');
  const horizontal = page.getByRole('list', {
    name: 'Horizontal leading labels',
  });
  await expect(horizontal).toHaveAttribute('data-orientation', 'horizontal');
  await expect(horizontal.locator('[aria-current="step"]')).toContainText(
    'Quarter two',
  );
  const entries = horizontal.locator(':scope > li');
  const first = await entries.nth(0).boundingBox();
  const second = await entries.nth(1).boundingBox();
  expect(second!.x).toBeGreaterThan(first!.x);
  const leadingDate = await entries
    .nth(0)
    .locator('[data-part="leading-time"]')
    .boundingBox();
  const marker = await entries
    .nth(0)
    .locator('[data-part="avatar"]')
    .boundingBox();
  expect(leadingDate!.y + leadingDate!.height).toBeLessThanOrEqual(marker!.y);
  const pipeline = page.getByRole('list', {
    name: 'Pipeline with expandable logs',
  });
  await pipeline.getByText('View log').first().click();
  await expect(pipeline.getByText('Build: output')).toBeVisible();
  await expect(
    pipeline.getByText('Running', { exact: true }).first(),
  ).toBeVisible();
  const deployment = page.getByRole('list', { name: 'Deployment history' });
  await expect(deployment.getByText('Failed', { exact: true })).toBeVisible();
  await expect(deployment.locator('[data-state="error"]')).toContainText(
    'feature/search',
  );
});

test('alternating milestones remain readable on narrow screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/activity-timeline/');
  const timeline = page.getByRole('list', { name: 'Alternating milestones' });
  await expect(timeline).toBeVisible();
  const rows = timeline.locator(':scope > li');
  const cards = rows.locator('.rv-activity-message-card');
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  expect(Math.abs(first!.x - second!.x)).toBeLessThan(2);
  expect(first!.width).toBeGreaterThan(120);
});
test('roadmap dates move above the track on narrow screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/components/activity-timeline/');
  const timeline = page.getByRole('list', {
    name: 'Roadmap with leading dates',
  });
  const row = timeline.locator(':scope > li').first();
  const date = row.locator('[data-part="leading-time"]');
  const card = row.locator('.rv-activity-message-card');
  await expect(date).toHaveText('Jan 2026');
  let dateBox = await date.boundingBox();
  let cardBox = await card.boundingBox();
  expect(dateBox!.x + dateBox!.width).toBeLessThan(cardBox!.x);
  await page.setViewportSize({ width: 390, height: 844 });
  dateBox = await date.boundingBox();
  cardBox = await card.boundingBox();
  expect(dateBox!.y + dateBox!.height).toBeLessThanOrEqual(cardBox!.y);
});
for (const theme of ['light', 'dark']) {
  test(`stepper navigates with keyboard in ${theme}`, async ({ page }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('revo-ui-theme', value),
      theme,
    );
    await page.goto('/components/stepper/');
    const nav = page.getByRole('navigation', { name: 'Setup', exact: true });
    const review = nav.getByRole('button', { name: /Review/ });
    await expect(review).toHaveAttribute('aria-current', 'step');
    await review.focus();
    await page.keyboard.press('ArrowRight');
    const finish = nav.getByRole('button', { name: /Finish/ });
    await expect(finish).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(finish).toHaveAttribute('aria-current', 'step');
  });
}

test('supports vertical and RTL arrow navigation without activating a step', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const vertical = page.getByRole('navigation', { name: 'Review stages' });
  const draft = vertical.getByRole('button', { name: 'Draft' });
  const proof = vertical.getByRole('button', { name: 'Proofread' });
  await draft.focus();
  await page.keyboard.press('ArrowDown');
  await expect(proof).toBeFocused();
  await expect(draft).toHaveAttribute('aria-current', 'step');
  await page.keyboard.press('ArrowUp');
  await expect(draft).toBeFocused();

  const rtl = page.getByRole('navigation', { name: 'إعداد المشروع' });
  const review = rtl.getByRole('button', { name: 'المراجعة' });
  await review.focus();
  await page.keyboard.press('ArrowLeft');
  const finish = rtl.getByRole('button', { name: 'إنهاء' });
  await expect(finish).toBeFocused();
  await page.keyboard.press('Space');
  await expect(finish).toHaveAttribute('aria-current', 'step');
});

test('validates forward navigation and preserves mounted panels through completion', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const stepper = page.locator('#workspace-setup');
  const input = stepper.getByRole('textbox', { name: 'Workspace name' });
  const next = stepper.getByRole('button', { name: 'Next' });
  const back = stepper.getByRole('button', { name: 'Back' });
  await expect(back).toBeDisabled();
  await next.click();
  await expect(stepper.getByText('Enter a workspace name.')).toBeVisible();
  await input.fill('Northstar');
  await next.click();
  await expect(stepper.getByText('Review Northstar.')).toBeVisible();
  await expect(input).toBeHidden();
  await back.click();
  await expect(input).toHaveValue('Northstar');
  await next.click();
  await next.click();
  await expect(stepper.getByText('Workspace ready')).toBeVisible();
  await expect(next).toBeDisabled();
  await back.click();
  await expect(stepper.getByText('Review Northstar.')).toBeVisible();
});

test('accordion disclosure keeps progress independent and focuses the next step', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const stepper = page.locator('#launch-checklist');
  const brief = stepper.getByRole('button', { name: /Set the project brief/ });
  const review = stepper.getByRole('button', {
    name: /Review the launch plan/,
  });
  const invite = stepper.getByRole('button', { name: /Invite collaborators/ });
  await expect(review).toHaveAttribute('aria-expanded', 'true');
  await expect(review).toHaveAttribute('aria-current', 'step');
  await review.focus();
  await page.keyboard.press('ArrowUp');
  await expect(brief).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(brief).toHaveAttribute('aria-expanded', 'true');
  await expect(review).toHaveAttribute('aria-expanded', 'false');
  await expect(review).toHaveAttribute('aria-current', 'step');
  await expect(
    stepper.getByRole('region', { name: /Set the project brief/ }),
  ).toBeVisible();
  await review.click();
  await stepper.getByRole('button', { name: 'Done, next step' }).click();
  await expect(invite).toHaveAttribute('aria-expanded', 'true');
  await expect(invite).toHaveAttribute('aria-current', 'step');
  await expect(invite).toBeFocused();
  await stepper.getByRole('button', { name: 'Done, next step' }).click();
  await expect(stepper.getByText('Launch checklist complete')).toBeVisible();
  await expect(stepper.locator('[data-part=completed]')).toBeFocused();
});

test('vertical step labels align with their markers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/stepper/');
  const steps = page
    .getByRole('navigation', { name: 'Review stages' })
    .locator('li');
  for (const step of await steps.all()) {
    const marker = await step.locator('[data-part="indicator"]').boundingBox();
    const title = await step.locator('[data-part="title"]').boundingBox();
    expect(
      Math.abs(title!.y + title!.height / 2 - (marker!.y + marker!.height / 2)),
    ).toBeLessThan(1);
  }
});

test('accordion panels share size and fade motion and honor reduced motion', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const panel = page.locator('#launch-checklist-panel-1');
  const trigger = page.getByRole('button', { name: /Review the launch plan/ });
  await expect(panel).toBeVisible();
  await panel.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
  await expect(panel).toHaveCSS(
    'transition-property',
    'block-size, opacity, display',
  );
  await trigger.evaluate((element) => (element as HTMLElement).click());
  await expect(panel).toHaveAttribute('inert', '');
  await expect(panel).toBeHidden();
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveAttribute('inert', '');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(panel).toHaveCSS('transition-duration', '0s');
});

test('animates only the enabled step marker on hover and honors motion preferences', async ({
  page,
}) => {
  await page.route('https://registry.npmjs.org/**', (route) => route.abort());
  await page.goto('/components/stepper/');
  const stepper = page.getByRole('navigation', { name: 'إعداد المشروع' });
  const finish = stepper.getByRole('button', { name: 'إنهاء' });
  await finish.click();
  await expect(finish).toHaveAttribute('aria-current', 'step');
  const review = stepper.getByRole('button', { name: 'المراجعة' });
  const marker = review.locator('[data-part="indicator"]');
  await expect(marker).toHaveCSS('scale', 'none');
  await review.hover();
  await expect(marker).toHaveCSS('scale', '1.12');
  await expect(review).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  await page.mouse.down();
  await expect(marker).toHaveCSS('scale', '0.96');
  await expect(review).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect(marker).toHaveCSS('scale', 'none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await review.hover();
  await expect(marker).toHaveCSS('scale', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await review.evaluate((element) =>
    element.closest('.rv-stepper')!.setAttribute('data-rv-ui-motion', 'off'),
  );
  await expect(marker).toHaveCSS('scale', '1');
});
