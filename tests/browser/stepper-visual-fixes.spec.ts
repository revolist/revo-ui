import { expect, test } from '@playwright/test';

test('nested stepper markers reflect each nested step state', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const example = page.locator('#example-expandable-phase-tasks');
  const nav = example.getByRole('navigation', { name: 'Prepare tasks' });
  const items = nav.locator(':scope > ol > li');
  const current = items.nth(0).locator('[data-part="indicator"]');
  const upcoming = items.nth(1).locator('[data-part="indicator"]');
  await expect(items.nth(0)).toHaveAttribute('data-state', 'current');
  await expect(items.nth(1)).toHaveAttribute('data-state', 'upcoming');
  expect(
    await current.evaluate((el) => getComputedStyle(el).backgroundColor),
  ).not.toBe(
    await upcoming.evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  await nav
    .locator('..')
    .evaluate((el) => el.setAttribute('data-orientation', 'horizontal'));
  await nav
    .locator(':scope > ol')
    .evaluate((el) => el.setAttribute('data-orientation', 'horizontal'));
  await expect(nav.locator(':scope > ol')).toHaveCSS('flex-direction', 'row');
});

test('bar-style steps do not show marker glyphs', async ({ page }) => {
  await page.goto('/components/stepper/');
  const example = page.getByRole('navigation', {
    name: 'Incident progress bars',
  });
  const completed = example.locator(
    ':scope > ol > li[data-state="complete"] [data-part="indicator"]',
  );
  await expect(completed).toHaveCSS('font-size', '0px');
  await expect(completed).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
});

test('horizontal navigation reveals the active stage and keeps labels readable on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/stepper/');
  const tracking = page.getByRole('navigation', {
    name: 'Order tracking stages',
  });
  const current = tracking.getByRole('button', { name: /In transit/ });
  const navBox = await tracking.boundingBox();
  const currentBox = await current.boundingBox();
  expect(currentBox!.x).toBeGreaterThanOrEqual(navBox!.x - 1);
  expect(currentBox!.x + currentBox!.width).toBeLessThanOrEqual(
    navBox!.x + navBox!.width + 1,
  );
  await tracking.scrollIntoViewIfNeeded();
  const pageY = await page.evaluate(() => window.scrollY);
  const delivered = tracking.getByRole('button', { name: /Delivered/ });
  await delivered.evaluate((element) => (element as HTMLButtonElement).click());
  await expect(delivered).toHaveAttribute('aria-current', 'step');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(pageY);
  const lastBox = await delivered.boundingBox();
  const visibleBox = await tracking.boundingBox();
  expect(lastBox!.x).toBeGreaterThanOrEqual(visibleBox!.x - 1);
  expect(lastBox!.x + lastBox!.width).toBeLessThanOrEqual(
    visibleBox!.x + visibleBox!.width + 1,
  );
  const content = page.getByRole('navigation', {
    name: 'Content for each step',
  });
  const label = content
    .getByRole('button', { name: /Preferences/ })
    .locator('[data-part="title"]');
  const metrics = await label.evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    lineHeight: Number.parseFloat(getComputedStyle(el).lineHeight),
  }));
  expect(metrics.height).toBeLessThanOrEqual(metrics.lineHeight * 1.5);
});

test('default markers are compact solid states and outlines are opt-in', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', {
    name: 'Vertical steps with descriptions',
  });
  const items = nav.locator(':scope > ol > li');
  const completed = items.nth(0).locator('[data-part="indicator"]');
  const current = items.nth(1).locator('[data-part="indicator"]');
  const upcoming = items.nth(2).locator('[data-part="indicator"]');
  await expect(current).toHaveCSS('width', '24px');
  await expect(current).toHaveCSS('outline-style', 'none');
  const theme = await nav.evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      complete: styles.getPropertyValue('--rv-ui-accent').trim(),
      current: styles.getPropertyValue('--rv-ui-accent').trim(),
    };
  });
  expect(
    await completed.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  ).toBe(
    await nav.evaluate((element, color) => {
      const probe = document.createElement('span');
      probe.style.backgroundColor = color;
      element.appendChild(probe);
      const result = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return result;
    }, theme.complete),
  );
  expect(
    await current.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  ).toBe(
    await nav.evaluate((element, color) => {
      const probe = document.createElement('span');
      probe.style.backgroundColor = color;
      element.appendChild(probe);
      const result = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return result;
    }, theme.current),
  );
  await expect(upcoming).toHaveCSS('border-style', 'solid');
  await nav
    .locator('..')
    .evaluate((element) =>
      element.setAttribute('data-indicator-style', 'outlined'),
    );
  await expect(current).toHaveCSS('outline-style', 'solid');
  await current.locator('..').focus();
  await expect(current.locator('..')).toHaveCSS('outline-style', 'solid');
});

test('dotted connectors use round dots and follow horizontal, vertical, RTL and responsive orientation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/components/stepper/');
  const setDotted = async (nav: ReturnType<typeof page.getByRole>) => {
    await nav
      .locator('..')
      .evaluate((el) => el.setAttribute('data-connector', 'dotted'));
    await nav
      .locator(':scope > ol')
      .evaluate((el) => el.setAttribute('data-connector', 'dotted'));
  };
  const horizontal = page.getByRole('navigation', {
    name: 'Shipment checkpoints',
  });
  await setDotted(horizontal);
  const horizontalLeg = horizontal.locator(':scope > ol > li').first();
  const style = (selector: typeof horizontalLeg) =>
    selector.evaluate((el) => {
      const css = getComputedStyle(el, '::after');
      return {
        image: css.backgroundImage,
        size: css.backgroundSize,
        color: css.color,
        width: css.width,
        height: css.height,
      };
    });
  expect((await style(horizontalLeg)).image).toContain('radial-gradient');
  expect((await style(horizontalLeg)).size).toBe('8px 4px');
  const currentLeg = horizontal.locator(':scope > ol > li').nth(1);
  expect((await style(horizontalLeg)).color).not.toBe(
    (await style(currentLeg)).color,
  );
  await horizontal
    .locator('..')
    .evaluate((el) => el.setAttribute('dir', 'rtl'));
  expect((await style(horizontalLeg)).image).toContain('radial-gradient');
  const vertical = page.getByRole('navigation', {
    name: 'Delivery route',
    exact: true,
  });
  await setDotted(vertical);
  const verticalLeg = vertical.locator(':scope > ol > li').first();
  expect((await style(verticalLeg)).size).toBe('4px 8px');
  expect((await style(verticalLeg)).width).toBe('4px');
  expect((await style(verticalLeg)).color).not.toBe(
    (await style(vertical.locator(':scope > ol > li').nth(1))).color,
  );
  const auto = page.getByRole('navigation', { name: 'Setup', exact: true });
  await setDotted(auto);
  await page.setViewportSize({ width: 390, height: 844 });
  const autoLeg = auto.locator(':scope > ol > li').first();
  expect((await style(autoLeg)).size).toBe('4px 8px');
  expect((await style(autoLeg)).width).toBe('4px');
});

for (const theme of ['light', 'dark']) {
  test(`stepper uses accessible theme accents and inherited customization in ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('revo-ui-theme', value),
      theme,
    );
    await page.goto('/components/stepper/');
    const nav = page.getByRole('navigation', {
      name: 'Vertical steps with descriptions',
    });
    const completed = nav
      .locator(':scope > ol > li')
      .first()
      .locator('[data-part="indicator"]');
    const colors = await completed.evaluate((element) => {
      const css = getComputedStyle(element);
      return { background: css.backgroundColor, foreground: css.color };
    });
    const luminance = (color: string) => {
      const values = color
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number)
        .map((value) => value / 255)
        .map((value) =>
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
        );
      return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
    };
    const lights = [
      luminance(colors.background),
      luminance(colors.foreground),
    ].sort((a, b) => b - a);
    expect((lights[0] + 0.05) / (lights[1] + 0.05)).toBeGreaterThanOrEqual(4.5);
    await nav.locator('..').evaluate((root) => {
      const host = root.parentElement!;
      host.style.setProperty('--rv-stepper-complete-color', 'rgb(28, 120, 65)');
      host.style.setProperty(
        '--rv-stepper-complete-foreground',
        'rgb(250, 245, 230)',
      );
      host.style.setProperty('--rv-stepper-marker-size', '28px');
      host.style.setProperty('--rv-stepper-marker-inset', '12px');
    });
    await expect(completed).toHaveCSS('background-color', 'rgb(28, 120, 65)');
    await expect(completed).toHaveCSS('color', 'rgb(250, 245, 230)');
    await expect(completed).toHaveCSS('width', '28px');
    await expect(
      nav.locator(':scope > ol > li').first().locator('button'),
    ).toHaveCSS('padding-left', '12px');
    const chevrons = page.getByRole('navigation', {
      name: 'Workflow chevrons',
    });
    await chevrons.locator('..').evaluate((root) => {
      root.parentElement!.style.setProperty(
        '--rv-stepper-complete-text',
        'rgb(23, 95, 48)',
      );
    });
    await expect(
      chevrons.locator(':scope > ol > li[data-state="complete"] > button'),
    ).toHaveCSS('color', 'rgb(23, 95, 48)');
  });
}

test('stepper progress uses the shared ProgressBar and its theme variables', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const example = page.locator('#example-progress-with-titles');
  const progress = example.getByRole('progressbar');
  await expect(progress).toHaveClass(/rv-progress-bar/);
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await expect(progress.locator('.rv-progress-bar__fill')).toHaveCSS(
    'width',
    /.+/,
  );
  await progress.evaluate((el) =>
    el.style.setProperty('--rv-progress-bar-height', '12px'),
  );
  await expect(progress.locator('.rv-progress-bar__track')).toHaveCSS(
    'height',
    '12px',
  );
  await example.getByRole('button', { name: /Settings/ }).click();
  await expect(progress).toHaveAttribute('aria-valuenow', '2');
});

test('inline connectors fill the space after the label without overlapping it', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Inline step titles' });
  const step = nav.locator(':scope > ol > li').first();
  const geometry = await step.evaluate((el) => {
    const line = getComputedStyle(el, '::after');
    const title = el
      .querySelector('[data-part="title"]')!
      .getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return {
      lineWidth: parseFloat(line.width),
      freeSpace: box.right - title.right,
    };
  });
  expect(geometry.lineWidth).toBeGreaterThan(32);
  expect(geometry.lineWidth).toBeLessThan(geometry.freeSpace);
});

test('route actions align to titles and arrival time uses a shared badge', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const stops = page.getByRole('navigation', {
    name: 'Delivery address stops',
  });
  const first = stops.locator(':scope > ol > li').first();
  const title = await first.locator('[data-part="title"]').boundingBox();
  const action = await first
    .getByRole('button', { name: /Arrival time/ })
    .boundingBox();
  expect(Math.abs(title!.x - action!.x)).toBeLessThanOrEqual(2);
  await expect(first.getByRole('button', { name: /Arrival time/ })).toHaveCSS(
    'padding-left',
    '0px',
  );
  const delivery = page.getByRole('navigation', {
    name: 'Delivery run details',
  });
  await expect(
    delivery.locator('.rv-badge').filter({ hasText: '10:30' }),
  ).toBeVisible();
  const current = delivery.locator(':scope > ol > li').nth(1);
  const currentTitle = await current
    .locator('[data-part="title"]')
    .boundingBox();
  const detailsAction = await current
    .getByRole('button', { name: 'Arrival details' })
    .boundingBox();
  expect(Math.abs(currentTitle!.x - detailsAction!.x)).toBeLessThanOrEqual(2);
});

test('basic step content uses a shared alert without a second border', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const example = page.locator('#example-content-for-each-step');
  const alert = example.getByRole('status');
  await expect(alert).toHaveClass(/rv-alert/);
  await expect(alert).toContainText('Add your name and contact details.');
  await example.getByRole('button', { name: /Preferences/ }).click();
  await expect(alert).toContainText('Choose your notification preferences.');
});

test('delivery checkpoints use primary color and keep details inside aligned columns', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const example = page.locator('#example-delivery-run-checkpoints');
  const stepper = example.locator('.rv-stepper');
  const accent = await stepper.evaluate((el) =>
    getComputedStyle(el).getPropertyValue('--rv-ui-accent').trim(),
  );
  const siteAccent = await page
    .locator('body')
    .evaluate((el) =>
      getComputedStyle(el).getPropertyValue('--rv-ui-accent').trim(),
    );
  expect(accent).toBe(siteAccent);
  const first = example.locator('[data-part="step"]').first();
  const title = await first.locator('[data-part="title"]').boundingBox();
  const details = await first
    .locator('.stepper-route-checkpoint-meta')
    .boundingBox();
  const item = await first.boundingBox();
  expect(details!.y - (title!.y + title!.height)).toBeGreaterThanOrEqual(6);
  expect(details!.x + details!.width).toBeLessThan(item!.x + item!.width - 8);
  const values = await first
    .locator('dd')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
  expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
});

for (const title of ['Rollback step cards', 'Rollback card rail']) {
  test(`${title} uses filled current and borderless completed states`, async ({
    page,
  }) => {
    await page.goto('/components/stepper/');
    const example = page.locator(
      `#example-${title.toLowerCase().replaceAll(' ', '-')}`,
    );
    const nav = example.getByRole('navigation');
    const steps = nav.locator(':scope > ol > li');
    const complete = steps.nth(0).locator(':scope > button');
    const current = steps.nth(1).locator(':scope > button');
    const upcoming = steps
      .nth(2)
      .locator(':scope > button [data-part="indicator"]');
    await expect(complete).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    const colors = await current.evaluate((el) => ({
      background: getComputedStyle(el).backgroundColor,
      color: getComputedStyle(el).color,
    }));
    expect(colors.background).not.toBe('rgba(0, 0, 0, 0)');
    const primary = await example
      .getByRole('button', { name: 'Next' })
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(colors.background).toBe(primary);
    await expect(upcoming).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    await nav.getByRole('button', { name: /Verify/ }).click();
    await expect(nav.getByRole('button', { name: /Verify/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
  });
}

test('breadcrumb separators are centered on their step titles', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page
    .locator('#example-onboarding-breadcrumb')
    .getByRole('navigation');
  const item = nav.locator(':scope > ol > li').first();
  const centers = await item.evaluate((el) => {
    const title = el
      .querySelector('[data-part="title"]')!
      .getBoundingClientRect();
    const itemBox = el.getBoundingClientRect();
    const separator = getComputedStyle(el, '::after');
    const matrix = new DOMMatrixReadOnly(separator.transform);
    return {
      title: title.top + title.height / 2,
      arrow:
        itemBox.top +
        parseFloat(separator.top) +
        matrix.m42 +
        parseFloat(separator.height) / 2,
    };
  });
  expect(Math.abs(centers.arrow - centers.title)).toBeLessThanOrEqual(1.5);
});

test('purchase order details use the shared accordion with a left-aligned list', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Purchase orders' });
  const openPanel = nav.locator('[data-part="panel"]:visible');
  const title = await nav
    .getByRole('button', { name: /Purchase order 2/ })
    .locator('[data-part="title"]')
    .boundingBox();
  const list = await openPanel.locator('.purchase-order-checks').boundingBox();
  expect(Math.abs(title!.x - list!.x)).toBeLessThanOrEqual(2);
  const details = openPanel.locator('.rv-collapsible-section');
  await expect(details).not.toHaveAttribute('open', '');
  await details.locator('summary').click();
  await expect(details).toHaveAttribute('open', '');
  await expect(
    details.getByText('Review invoice and payment details.'),
  ).toBeVisible();
});

test('horizontal workflow rail and segments avoid duplicated tracks', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const rail = page.locator('#example-workflow-rail');
  const marker = rail
    .getByRole('navigation')
    .locator(':scope > ol > li')
    .first()
    .locator(':scope > button');
  await expect(marker).toHaveCSS('border-left-width', '0px');
  const segments = page.locator('#example-workflow-segments');
  await expect(segments.getByRole('progressbar')).toHaveCount(0);
  await expect(segments.getByRole('navigation')).toBeVisible();
  const payment = page.locator('#example-payment-method-stages');
  await expect(payment.getByRole('progressbar')).toHaveCount(0);
  await expect(payment.getByRole('navigation')).toBeVisible();
});

test('horizontal card icons stay close to their labels and retain focus', async ({
  page,
}) => {
  await page.goto('/components/stepper/');
  const nav = page.getByRole('navigation', { name: 'Rollback steps' });
  const button = nav.getByRole('button', { name: /Stop traffic/ });
  const icon = await button.locator('svg').boundingBox();
  const title = await button.locator('[data-part="title"]').boundingBox();
  expect(title!.y - (icon!.y + icon!.height)).toBeLessThanOrEqual(8);
  await button.focus();
  await expect(button).toBeFocused();
});

test('freight checkpoint columns keep metadata separated at desktop and mobile widths', async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/components/stepper/');
    const nav = page.getByRole('navigation', {
      name: 'Freight route checkpoints',
    });
    const columns = nav.locator(':scope > ol > li');
    const gap = await columns.nth(0).evaluate((el) => {
      const first = el
        .querySelector('.stepper-route-checkpoint-meta')!
        .getBoundingClientRect();
      const next = el
        .nextElementSibling!.querySelector('.stepper-route-checkpoint-meta')!
        .getBoundingClientRect();
      return next.left - first.right;
    });
    expect(gap).toBeGreaterThanOrEqual(30);
    expect(await nav.evaluate((el) => el.scrollWidth >= el.clientWidth)).toBe(
      true,
    );
  }
});
