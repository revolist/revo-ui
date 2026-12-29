import { readFileSync } from 'node:fs';
import { test, expect } from './gallery-test';
import { chooseOption } from './choose-option';

const componentPages = JSON.parse(
  readFileSync(
    new URL('../../src/component-pages.json', import.meta.url),
    'utf8',
  ),
) as Array<{ id: string; examples: string[] }>;

test('curated home widgets work and lead to component documentation', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Components fordata-rich applications.',
  );
  await expect(page.locator('.home-widget')).toHaveCount(8);
  await expect(page.locator('.catalog-sidebar')).toHaveCount(0);
  const portraits = page.locator('.finance-transaction img');
  await expect(portraits).toHaveCount(3);
  await expect
    .poll(() =>
      portraits.evaluateAll((images) =>
        images.every(
          (image) =>
            (image as HTMLImageElement).complete &&
            (image as HTMLImageElement).naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);
  const revenue = page.locator('.finance-revenue');
  await expect(revenue.locator('.rv-distribution-chart__datum')).toHaveCount(6);
  const initialRevenue = await revenue.locator('.finance-amount').textContent();
  await chooseOption(
    page.getByRole('combobox', { name: 'Reporting period', exact: true }),
    'Last 12 months',
  );
  await expect(revenue.locator('.rv-distribution-chart__datum')).toHaveCount(
    12,
  );
  await expect(revenue.locator('.finance-amount')).not.toHaveText(
    initialRevenue!,
  );
  await chooseOption(
    page.getByRole('combobox', { name: 'Transaction status', exact: true }),
    'Pending',
  );
  await expect(page.locator('.finance-transaction')).toHaveCount(1);
  await expect(page.locator('.finance-transaction')).toContainText(
    'Northstar Labs',
  );
  await page
    .getByRole('spinbutton', { name: 'Savings contribution' })
    .fill('750');
  await page.getByRole('button', { name: 'Add funds', exact: true }).click();
  await expect(
    page.getByRole('status', { name: 'Savings balance' }),
  ).toHaveText('$14,950.00');
  const savingsSlider = page.getByRole('slider', {
    name: 'Savings goal completion',
  });
  await expect(savingsSlider).toHaveValue('14950');
  await expect(
    page.locator('.finance-savings .rv-slider-field__value'),
  ).toHaveText('75%');
  await savingsSlider.focus();
  await savingsSlider.press('ArrowRight');
  await expect(
    page.getByRole('status', { name: 'Savings balance' }),
  ).toHaveText('$15,000.00');
  await expect(savingsSlider).toHaveAttribute(
    'aria-valuetext',
    '$15,000.00 of $20,000.00',
  );
  await page
    .getByRole('link', { name: 'Explore', exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/components\/button\/$/);
  await expect(page.locator('.catalog-section')).toHaveCount(1);
  await page
    .locator('.catalog-example-heading')
    .getByRole('link', { name: 'Button variants', exact: true })
    .click();
  await expect(page).toHaveURL(
    /\/components\/button\/(?:#example-button-variants)?$/,
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button');
  expect(await page.locator('.catalog-example').count()).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Solid', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Button action' })).toHaveText(
    'Solid clicked',
  );
  const expand = page
    .getByRole('button', { name: 'View code', exact: true })
    .first();
  await expect(expand).toHaveAttribute('aria-expanded', 'false');
  await expand.click();
  await expect(
    page.getByRole('button', { name: 'Collapse code' }),
  ).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.example-code pre').first()).toContainText(
    '<Button',
  );
  await expect(page.locator('.syntax-string').first()).toBeVisible();
  await page.getByRole('button', { name: 'Full source', exact: true }).click();
  await expect(page.locator('.example-code pre').first()).toContainText(
    "from '@revolist/ui/preact'",
  );
  await page.getByRole('button', { name: 'Collapse code' }).click();
  await expect(
    page.getByRole('button', { name: 'View code' }).first(),
  ).toHaveAttribute('aria-expanded', 'false');
});

test('deep links, searchable navigation, history and missing routes', async ({
  page,
}) => {
  await page.goto('/#component/select');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Select');
  await expect(page.locator('#example-select')).toBeVisible();
  await expect(page).toHaveURL(/\/components\/select\/#example-select$/);
  const search = page.getByRole('searchbox', { name: 'Find a component' });
  await search.fill('switch');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Select');
  await page
    .getByRole('navigation', { name: 'Component sections' })
    .getByRole('link', { name: 'Switch', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Switch');
  await expect(page).toHaveURL(/\/components\/switch\/$/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Select');
  await page.goto('/#component/not-a-component');
  await expect(
    page.getByRole('heading', { name: 'Component not found' }),
  ).toBeVisible();
});

test('mobile overview and component code stay within the viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.home-widget')).toHaveCount(8);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.goto('/#component/select');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Select');
  const browse = page.getByRole('button', {
    name: 'Browse components',
    exact: true,
  });
  await expect(page.locator('.catalog-sidebar')).toBeHidden();
  await browse.click();
  await expect(page.locator('.catalog-sidebar')).toBeVisible();
  await page.getByRole('button', { name: 'Close navigation' }).click();
  await expect(page.locator('.catalog-sidebar')).toBeHidden();
  const example = page.locator('.catalog-example').first();
  const usage = example.getByRole('region', { name: /usage$/ });
  const toggle = example.getByRole('button', {
    name: 'View code',
    exact: true,
  });
  await expect(usage).toBeHidden();
  await toggle.press('Enter');
  await expect(usage).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await example.getByRole('button', { name: 'Collapse code' }).press('Enter');
  await expect(usage).toBeHidden();
  await expect(toggle).toBeFocused();
  await expect(page.locator('select')).toHaveCount(0);
});

test('home charts link to their own preview and formatted source', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Area chart', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Charts and range selection',
  );
  expect(await page.locator('.catalog-example').count()).toBeGreaterThan(1);
  const area = page.locator('#example-gradient-area');
  await area.getByRole('button', { name: 'View code', exact: true }).click();
  await expect(area.locator('.example-code pre')).toContainText('<AreaChart');
});

test('additional finance widgets update allocation and invoices', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.finance-cashflow')).toHaveCount(0);
  await chooseOption(
    page.getByRole('combobox', { name: 'Allocation profile', exact: true }),
    'Growth',
  );
  const equityWeight = page
    .getByRole('table', { name: 'Portfolio holdings' })
    .getByRole('row')
    .nth(1)
    .locator('td')
    .nth(1);
  await expect(equityWeight.getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '70',
  );
  await expect(equityWeight.locator('span').last()).toHaveText('70%');
  const bar = (await equityWeight.getByRole('progressbar').boundingBox())!;
  const label = (await equityWeight.locator('span').last().boundingBox())!;
  expect(label.x).toBeGreaterThanOrEqual(bar.x + bar.width);
  await page
    .getByRole('checkbox', { name: 'Select INV-1051', exact: true })
    .check();
  await page.getByRole('button', { name: 'Mark as paid', exact: true }).click();
  await expect(
    page.getByRole('status', { name: 'Outstanding invoice total' }),
  ).toHaveText('$5,050.00');
  await expect(
    page.getByRole('checkbox', { name: 'Select INV-1051', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Mark as paid', exact: true }),
  ).toBeDisabled();
  await expect(page.locator('.finance-subscriptions')).toHaveCount(0);
});

test('UI-only finance previews, portfolio breakdown and invoice table work together', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(
    page.getByRole('group', { name: 'Net cash flow over time', exact: true }),
  ).toHaveCount(0);
  const holdings = page.getByRole('table', { name: 'Portfolio holdings' });
  await expect(holdings.getByRole('row')).toHaveCount(4);
  await expect(holdings).toContainText('$21,000.00');
  const invoiceTable = page.getByRole('table', { name: 'Invoice details' });
  await chooseOption(
    page.getByRole('combobox', { name: 'Sort invoices', exact: true }),
    'Amount: high to low',
  );
  await expect(invoiceTable.getByRole('row').nth(1)).toContainText('INV-1053');
  await page.getByRole('searchbox', { name: 'Search invoices' }).fill('Orbit');
  await expect(invoiceTable.getByRole('row')).toHaveCount(2);
  await expect(invoiceTable).toContainText('INV-1052');
  await page
    .getByRole('searchbox', { name: 'Search invoices' })
    .fill('not-a-client');
  await expect(
    page.getByText('No matching invoices.', { exact: true }),
  ).toBeVisible();
  await chooseOption(
    page.getByRole('button', { name: 'Theme', exact: true }),
    'Dark',
  );
  await expect(holdings).toBeVisible();

  await page
    .getByRole('link', { name: 'Explore', exact: true })
    .first()
    .click();
  await page.goBack();
  await expect(
    page.getByRole('table', { name: 'Portfolio holdings' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('weekly planner combines independent member schedules, capacity and priorities', async ({
  page,
}) => {
  await page.goto('/');
  const planner = (await page.locator('.home-weekly-planner').boundingBox())!;
  const portfolio = (await page.locator('.finance-allocation').boundingBox())!;
  expect(Math.abs(planner.width - portfolio.width)).toBeLessThan(2);
  expect(planner.y).toBeLessThan(portfolio.y);
  const recent = (await page.locator('.finance-recent').boundingBox())!;
  expect(Math.abs(recent.y - portfolio.y)).toBeLessThan(2);
  const grid = (await page
    .getByRole('grid', { name: 'Weekly focus plan' })
    .boundingBox())!;
  const controls = (await page
    .getByRole('complementary', { name: 'Weekly priorities' })
    .boundingBox())!;
  expect(controls.y).toBeGreaterThanOrEqual(grid.y + grid.height);
  await expect(
    page.getByRole('status', { name: 'Planned focus hours' }),
  ).toHaveText('14h / 40h');
  const chart = page.getByRole('group', { name: 'Focus hours by day' });
  await expect(
    chart.getByRole('listitem', { name: 'Mon. Monday: 4 hours' }),
  ).toBeVisible();
  await expect(
    chart.getByRole('listitem', { name: 'Sat. Saturday: 0 hours' }),
  ).toBeVisible();
  await expect(
    chart
      .getByRole('listitem', { name: 'Mon. Monday: 4 hours' })
      .locator('.rv-distribution-chart__bar'),
  ).toHaveAttribute('style', /height:\s*100%/);
  const slot = page
    .getByRole('grid', { name: 'Weekly focus plan' })
    .getByRole('gridcell', {
      name: 'Monday 08:00–10:00, selected',
      exact: true,
    });
  await slot.focus();
  await slot.press('Space');
  await expect(
    page.getByRole('status', { name: 'Planned focus hours' }),
  ).toHaveText('12h / 40h');
  await expect(
    chart.getByRole('listitem', { name: 'Mon. Monday: 2 hours' }),
  ).toBeVisible();
  await expect(
    chart
      .getByRole('listitem', { name: 'Mon. Monday: 2 hours' })
      .locator('.rv-distribution-chart__bar'),
  ).toHaveAttribute('style', /height:\s*50%/);
  await chooseOption(
    page.getByRole('combobox', { name: 'Planning team member', exact: true }),
    'Sam Rivera',
  );
  await expect(
    page.getByRole('status', { name: 'Planned focus hours' }),
  ).toHaveText('10h / 40h');
  await expect(
    chart.getByRole('listitem', { name: 'Tue. Tuesday: 4 hours' }),
  ).toBeVisible();
  const samSlot = page
    .getByRole('grid', { name: 'Weekly focus plan' })
    .getByRole('gridcell', {
      name: 'Tuesday 08:00–10:00, selected',
      exact: true,
    });
  await samSlot.focus();
  await samSlot.press('Space');
  await expect(
    chart.getByRole('listitem', { name: 'Tue. Tuesday: 2 hours' }),
  ).toBeVisible();
  const priority = page.getByRole('checkbox', {
    name: 'Protect time for deep work',
    exact: true,
  });
  await priority.check();
  await expect(priority).toBeChecked();
  await page.getByRole('button', { name: 'Reset week', exact: true }).click();
  await expect(priority).not.toBeChecked();
  await expect(
    chart.getByRole('listitem', { name: 'Tue. Tuesday: 4 hours' }),
  ).toBeVisible();
  await chooseOption(
    page.getByRole('combobox', { name: 'Planning team member', exact: true }),
    'Alex Morgan',
  );
  await expect(
    page.getByRole('status', { name: 'Planned focus hours' }),
  ).toHaveText('12h / 40h');
  await expect(
    chart.getByRole('listitem', { name: 'Mon. Monday: 2 hours' }),
  ).toBeVisible();
});

test('header theme button and customize panel animation switch work', async ({
  page,
}) => {
  await page.goto('/');
  const theme = page.getByRole('button', { name: 'Theme', exact: true });
  await expect(theme.locator('svg')).toHaveCount(1);
  await theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  const motion = page.getByRole('switch', { name: 'Animations', exact: true });
  await motion.uncheck();
  await expect(page.locator('html')).toHaveAttribute(
    'data-rv-ui-motion',
    'off',
  );
  await motion.check();
  await expect(page.locator('html')).not.toHaveAttribute(
    'data-rv-ui-motion',
    'off',
  );
});

test('component search remains visible while sidebar navigation scrolls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto('/#buttons');
  const sidebar = page.locator('.catalog-sidebar');
  await sidebar.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const search = (await page
    .getByRole('searchbox', { name: 'Find a component' })
    .boundingBox())!;
  const bounds = (await sidebar.boundingBox())!;
  expect(search.y).toBeGreaterThanOrEqual(bounds.y);
  expect(search.y + search.height).toBeLessThan(bounds.y + 70);
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('slider');
  await expect(
    sidebar.getByRole('link', { name: 'Sliders', exact: true }),
  ).toBeVisible();
});

test('spending highlights only the largest category in orange', async ({
  page,
}) => {
  await page.goto('/');
  const colors = await page
    .locator('.finance-spending .rv-distribution-chart__bar')
    .evaluateAll((bars) =>
      bars.map((bar) => getComputedStyle(bar).backgroundColor),
    );
  expect(colors.filter((color) => color === 'rgb(249, 115, 22)')).toHaveLength(
    1,
  );
  expect(colors[0]).toBe('rgb(249, 115, 22)');
  const firstDatum = page
    .locator('.finance-spending [role="listitem"]')
    .first();
  await firstDatum.scrollIntoViewIfNeeded();
  await firstDatum.hover();
  await expect(firstDatum.getByRole('tooltip')).toBeVisible();
  const marker = page
    .locator('.finance-spending .rv-distribution-chart__tooltip i')
    .first();
  await expect(marker).toHaveCSS('background-color', colors[0]);
  expect(new Set(colors.slice(1)).size).toBe(1);
  expect(colors[1]).not.toBe(colors[0]);
});

test('rounded buttons share pill styling across variants and navigation', async ({
  page,
}) => {
  await page.goto('/#buttons');
  const pills = page.locator('#example-rounded-buttons .rv-btn-rounded');
  await expect(pills).toHaveCount(8);
  for (const pill of await pills.all()) {
    await expect(pill).toHaveCSS('border-radius', '9999px');
    await expect(pill).not.toHaveAttribute('rounded');
  }
  await page.getByRole('link', { name: 'Browse sliders', exact: true }).click();
  await expect(page).toHaveURL(/\/components\/sliders\/$/);
  await page.goto('/');
  await expect(page.locator('.home-browse .rv-btn-rounded')).toHaveCount(7);
});

test('solid home navigation button retains contrasting text', async ({
  page,
}) => {
  await page.goto('/');
  const button = page
    .getByRole('link', { name: 'Explore', exact: true })
    .first();
  const colors = await button.evaluate((el) => ({
    text: getComputedStyle(el).color,
    background: getComputedStyle(el).backgroundColor,
  }));
  expect(colors.text).not.toBe(colors.background);
  expect(colors.text).toBe('rgb(255, 255, 255)');
});

test('framework guide covers supported adapters and works on mobile', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Library pages' })
    .getByRole('link', { name: 'Docs', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Getting started',
  );
  await expect(
    page.getByRole('heading', { name: 'Install the package', exact: true }),
  ).toBeVisible();
  await expect(page.locator('.framework-card')).toHaveCount(0);
  const navigation = page.getByRole('navigation', {
    name: 'Documentation navigation',
  });
  for (const name of [
    'React',
    'Vue',
    'Angular',
    'Svelte',
    'Preact',
    'Vanilla TypeScript',
  ]) {
    await navigation.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      `${name} integration`,
    );
    await expect(page.locator('.framework-card')).toHaveCount(1);
  }
  await navigation.getByRole('link', { name: 'Svelte', exact: true }).click();
  await expect(page.locator('#svelte pre')).toContainText(
    '@revolist/ui/svelte',
  );
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.locator('#svelte summary').click();
  await expect(page.locator('#svelte pre')).toBeHidden();
});

for (const width of [1280, 390]) {
  for (const theme of ['light', 'dark']) {
    test(`documentation categories keep every guide accessible at ${width}px in ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(
        (value) => localStorage.setItem('revo-ui-theme', value),
        theme,
      );
      await page.goto('/frameworks/');
      const navigation = page.getByRole('navigation', {
        name: 'Documentation navigation',
      });
      const categories = {
        Essentials: [
          'Getting started',
          'Framework content and slots',
          'AI Skills',
          'JavaScript / CDN',
          'Bundle size',
          'Themes and presets',
          'Customize components',
          'Accessibility',
        ],
        'Framework adapters': [
          'React',
          'Vue',
          'Angular',
          'Svelte',
          'Preact',
          'Vanilla TypeScript',
        ],
        'Server rendering': [
          'SSR',
          'Next.js SSR',
          'Nuxt SSR',
          'SvelteKit SSR',
          'Astro SSR',
          'Angular SSR',
          'React Router SSR',
          'TanStack Start SSR',
          'NestJS',
        ],
        Integrations: ['Refine', 'Lovable'],
      };
      await expect(navigation.getByRole('group')).toHaveCount(4);
      for (const [category, links] of Object.entries(categories)) {
        await expect(
          navigation
            .getByRole('group', { name: category, exact: true })
            .getByRole('link'),
        ).toHaveText(links);
      }
      await expect(navigation.getByRole('link')).toHaveCount(
        Object.values(categories).reduce(
          (count, links) => count + links.length,
          0,
        ),
      );
      await navigation
        .getByRole('link', { name: 'Next.js SSR', exact: true })
        .click();
      await expect(
        navigation.getByRole('link', { name: 'Next.js SSR', exact: true }),
      ).toHaveAttribute('aria-current', 'page');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Next.js App Router and Revo UI',
      );
      await navigation
        .getByRole('link', { name: 'Refine', exact: true })
        .click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Refine and Revo UI',
      );
      await expect(navigation.locator('[aria-current="page"]')).toHaveText(
        'Refine',
      );
      if (width === 390) {
        const groups = await navigation
          .getByRole('group')
          .evaluateAll((elements) =>
            elements.map((element) => {
              const bounds = element.getBoundingClientRect();
              return { top: bounds.top, bottom: bounds.bottom };
            }),
          );
        for (let index = 1; index < groups.length; index++) {
          expect(
            groups[index].top - groups[index - 1].bottom,
          ).toBeGreaterThanOrEqual(20);
        }
        await page
          .getByRole('button', { name: 'Customize', exact: true })
          .click();
        await page
          .getByRole('switch', { name: 'Right to left', exact: true })
          .click();
        await expect(page.locator('main')).toHaveAttribute('dir', 'rtl');
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    });
  }
}

test('overview introduces frameworks and links to adapter pages', async ({
  page,
}) => {
  await page.goto('/');
  const section = page.locator('.home-hero .home-frameworks');
  await expect(section.getByRole('heading')).toHaveText(
    'Fits the stack you already use.',
  );
  await expect(section.locator('.home-framework-card')).toHaveCount(6);
  await section.getByRole('link', { name: /Vue/ }).click();
  await expect(page).toHaveURL(/\/frameworks\/vue\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Vue integration',
  );
});

test('hero framework link jumps to overview integrations', async ({ page }) => {
  await page.goto('/');
  await page.locator('.home-framework-link').first().click();
  await expect(page).toHaveURL(/#frameworks$/);
  await expect(page.locator('#frameworks')).toBeVisible();
  await expect(page.locator('.home-hero')).toHaveCount(1);
});

test('framework hero and cards load SVG logos', async ({ page }) => {
  await page.goto('/');
  const logos = page.locator(
    '.home-framework-links img, .home-framework-card img',
  );
  await expect(logos).toHaveCount(12);
  await expect
    .poll(() =>
      logos.evaluateAll((images) =>
        images.every(
          (image) =>
            (image as HTMLImageElement).complete &&
            (image as HTMLImageElement).naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);
});

test('home AI skills link reaches the project installation instructions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const skills = page.locator('.home-hero').getByRole('region', {
    name: 'Revo UI skills for your coding agent',
  });
  const agents = skills.getByRole('listitem');
  await expect(agents).toHaveCount(5);
  const marks = agents.locator('img');
  await expect(marks).toHaveCount(5);
  await expect
    .poll(() =>
      marks.evaluateAll((images: HTMLImageElement[]) =>
        images.every((image) => image.complete && image.naturalWidth > 0),
      ),
    )
    .toBe(true);
  await expect(agents.locator('strong')).toHaveText([
    'Codex',
    'Claude Code',
    'Cursor',
    'GitHub Copilot',
    'Windsurf',
  ]);
  await expect(agents.filter({ hasText: 'GitHub Copilot' })).toContainText(
    'Review component usage',
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);

  await skills.getByRole('link', { name: 'Set up AI skills' }).click();
  await expect(page).toHaveURL(
    /\/frameworks\/ai-skills\/#install-in-your-project$/,
  );
  await expect(
    page.getByRole('heading', { name: 'Install in your project' }),
  ).toBeVisible();

  for (const [name, flag] of [
    ['Codex', 'codex'],
    ['Claude Code', 'claude-code'],
    ['Cursor', 'cursor'],
    ['GitHub Copilot', 'github-copilot'],
    ['Windsurf', 'windsurf'],
  ]) {
    await page.goto('/');
    await agents.getByRole('link', { name: new RegExp(`^${name} `) }).click();
    await expect(page).toHaveURL(`/frameworks/ai-skills/#${flag}-setup`);
    const heading = page.getByRole('heading', { name: `${name} setup` });
    await expect(heading).toBeInViewport();
    await expect(page.locator(`#${flag}-setup + pre`)).toContainText(
      `-a ${flag}`,
    );
  }
});

test('resource selection page includes user photos in selected value and options', async ({
  page,
}) => {
  await page.goto('/components/resource-selection/');
  const select = page.getByRole('combobox', {
    name: 'Choose a team member',
    exact: true,
  });
  await expect(select.locator('img')).toHaveCount(1);
  await select.click();
  const popup = page.locator(
    '#' + (await select.getAttribute('aria-controls')),
  );
  await expect(popup.getByRole('option').locator('img')).toHaveCount(2);
  await popup.getByRole('option', { name: 'Sam Rivera', exact: true }).click();
  await expect(select).toHaveText('Sam Rivera');
  await expect(select.locator('img')).toHaveCount(1);
});

test('header repository link, favicon and pre-rendered SEO work together', async ({
  page,
  request,
}) => {
  const response = await request.get('/');
  const html = await response.text();
  expect(html).toMatch(
    /<h1[^>]*>Components for<br\s*\/?\s*>data-rich applications\.<\/h1>/,
  );
  expect(html).toContain('https://ui.rv-grid.com/og-image.png');
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'Revo UI on GitHub', exact: true }),
  ).toHaveAttribute('href', 'https://github.com/revolist/revo-ui');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    'href',
    '/favicon.svg',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('.home-hero')).toHaveCount(1);
});

test('footer product names link to RevoGrid and Pro documentation', async ({
  page,
}) => {
  await page.goto('/');
  const footer = page.locator('.catalog-footer');
  const products = {
    RevoGrid: 'https://rv-grid.com/',
    'Grid Pro': 'https://pro.rv-grid.com/',
    Pivot: 'https://rv-grid.com/pivot/',
    Charts: 'https://rv-grid.com/charts/',
    Gantt: 'https://rv-grid.com/gantt/',
    Scheduler: 'https://rv-grid.com/jsscheduler/',
    Kanban: 'https://rv-grid.com/kanban/',
  };
  for (const [name, url] of Object.entries(products)) {
    await expect(
      footer.getByRole('link', { name, exact: true }),
    ).toHaveAttribute('href', url);
  }
});

test('header navigation omits the star request on desktop and mobile', async ({
  page,
}) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/components/timeline-track/');
    const navigation = page.getByRole('navigation', { name: 'Library pages' });
    await expect(
      navigation.getByRole('link', { name: 'Star on GitHub' }),
    ).toHaveCount(0);
    await expect(navigation.getByRole('link')).toHaveText([
      'Overview',
      'Components',
      'Docs',
      'API',
    ]);
  }
});

test('wide planner keeps member controls in the grid column beside the summary', async ({
  page,
}) => {
  await page.goto('/');
  const planner = page.locator('.home-weekly-planner');
  await planner.evaluate((element) => {
    element.style.width = '1000px';
    element.style.maxWidth = 'none';
  });
  const controls = (await planner
    .locator('.planning-member-actions')
    .boundingBox())!;
  const summary = (await planner
    .getByRole('complementary', { name: 'Weekly priorities' })
    .boundingBox())!;
  const gridPanel = (await planner
    .locator('.planning-grid-panel')
    .boundingBox())!;
  expect(controls.x + controls.width).toBeLessThanOrEqual(summary.x);
  expect(Math.abs(summary.y - gridPanel.y)).toBeLessThan(5);
});

test('resource selection has a dedicated picker page', async ({ page }) => {
  await page.goto('/components/resource-selection/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Resource selection',
  );
  await expect(
    page.getByRole('searchbox', { name: 'Search people' }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Component sections' })
      .getByRole('link', {
        name: 'Resource selection',
        exact: true,
      }),
  ).toBeVisible();
  await page.goto('/components/multi-selects-autocomplete/');
  await expect(
    page.getByRole('searchbox', { name: 'Search people' }),
  ).toHaveCount(0);
});

test('sidebar groups component families and restores browsing state after filtering', async ({
  page,
}) => {
  await page.goto('/components/button/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  const buttons = nav.getByRole('button', {
    name: 'Buttons',
    exact: true,
  });
  const dates = nav.getByRole('button', { name: 'Dates & time', exact: true });
  const inputs = nav.getByRole('button', { name: 'Inputs', exact: true });
  const calendar = nav.getByRole('link', {
    name: 'Calendar and dates',
    exact: true,
  });
  const search = page.getByRole('searchbox', { name: 'Find a component' });

  await expect(buttons).toHaveAttribute('aria-expanded', 'true');
  await expect(dates).toHaveAttribute('aria-expanded', 'false');
  await expect(calendar).toBeHidden();
  await dates.focus();
  await dates.press('Enter');
  await expect(dates).toHaveAttribute('aria-expanded', 'true');
  await expect(calendar.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(calendar).toBeVisible();
  await expect(dates.locator('.catalog-group-count')).toHaveText(
    String(await nav.locator('#catalog-nav-dates-time > li > a').count()),
  );

  await search.fill('sliders');
  await expect(inputs).toHaveAttribute('aria-expanded', 'true');
  await expect(
    nav.getByRole('link', { name: 'Sliders', exact: true }),
  ).toBeVisible();
  await expect(calendar).toBeHidden();
  await search.clear();
  await expect(dates).toHaveAttribute('aria-expanded', 'true');
  await expect(inputs).toHaveAttribute('aria-expanded', 'false');

  const directory = nav.getByRole('link', {
    name: 'All components',
    exact: true,
  });
  await directory.click();
  await expect(page).toHaveURL(/\/components\/$/);
  await expect(directory).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('navigation', { name: 'All components' }),
  ).toBeVisible();
  await expect(dates).toHaveAttribute('aria-expanded', 'true');
});

test('sidebar finds individual controls and links to their examples', async ({
  page,
}) => {
  await page.goto('/components/button/');
  const navigation = page.getByRole('navigation', {
    name: 'Component sections',
  });
  const search = page.getByRole('searchbox', { name: 'Find a component' });
  await search.fill('mini calendar');
  const miniCalendar = navigation.getByRole('link', {
    name: 'Mini Calendar',
    exact: true,
  });
  await expect(miniCalendar).toBeVisible();
  await expect(miniCalendar.locator('svg')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
  await miniCalendar.click();
  await expect(page).toHaveURL(/\/components\/mini-calendar\/$/);
  await expect(page.locator('#example-mini-calendar')).toBeVisible();
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('benchmark card');
  await expect(
    navigation.getByRole('link', { name: 'Benchmark Card', exact: true }),
  ).toBeVisible();
  await search.fill('toast');
  await expect(
    navigation.getByRole('link', { name: 'Toaster', exact: true }),
  ).toBeVisible();
  await expect(
    navigation.getByRole('link', { name: 'Toast notifications', exact: true }),
  ).toHaveCount(0);
  await search.fill('MetricTile');
  await expect(
    navigation.getByRole('link', { name: 'Metric Tile', exact: true }),
  ).toHaveCount(0);
});

test('Button Group opens a dedicated page and restores Button on back', async ({
  page,
}) => {
  await page.goto('/components/button/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  const link = nav.getByRole('link', { name: 'Button Group', exact: true });
  await expect(link).toHaveAttribute('href', '/components/button-group/');
  await expect(
    nav.getByRole('link', { name: 'Icon Button', exact: true }),
  ).toBeVisible();
  await expect(
    nav.getByRole('link', { name: 'Svg Button', exact: true }),
  ).toHaveCount(0);
  await expect(
    nav.getByRole('link', { name: 'Svg Icon', exact: true }),
  ).toHaveCount(0);
  await link.click();
  await expect(page).toHaveURL(/\/components\/button-group\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Button Group',
  );
  await expect(page.locator('#example-button-group')).toBeVisible();
  await expect(page.locator('#example-button-variants')).toHaveCount(0);
  await expect(link).toHaveAttribute('aria-current', 'location');
  await expect(nav.locator('[aria-current="location"]')).toHaveCount(1);
  await expect(
    nav.getByRole('link', { name: 'ButtonGroup', exact: true }),
  ).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/components\/button\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button');
  await expect(page.locator('#example-button-variants')).toBeVisible();
  await expect(page.locator('#example-button-group')).toHaveCount(0);
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('toaster');
  await expect(
    nav.getByRole('link', { name: 'Toaster', exact: true }),
  ).toHaveAttribute('href', '/components/toaster/');
});

test('legacy Button family anchors resolve to the dedicated component', async ({
  page,
}) => {
  await page.goto('/components/buttons/#example-button-group');
  await expect(page).toHaveURL(
    /\/components\/button-group\/#example-button-group$/,
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Button Group',
  );
  await expect(page.locator('#example-button-group')).toBeVisible();
});

test('sidebar restores the active component position on reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto(
    '/components/status-and-feedback/#example-toast-notifications',
  );
  const sidebar = page.locator('#component-navigation');
  const navigation = sidebar.getByRole('navigation', {
    name: 'Component sections',
  });
  const active = sidebar.getByRole('link', { name: 'Toaster', exact: true });
  await expect(active).toHaveAttribute('aria-current', 'location');
  await page.reload();
  await expect(active).toHaveAttribute('aria-current', 'location');
  await expect
    .poll(() => navigation.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  const positions = await navigation.evaluate((element) => {
    const item = [...element.querySelectorAll('a')].find(
      (link) => link.textContent?.trim() === 'Toaster',
    )!;
    const bounds = element.getBoundingClientRect();
    const target = item.getBoundingClientRect();
    return {
      top: target.top - bounds.top,
      bottom: bounds.bottom - target.bottom,
    };
  });
  expect(positions.top).toBeGreaterThanOrEqual(0);
  expect(positions.bottom).toBeGreaterThanOrEqual(0);
});

test('sidebar navigation updates content without reloading and supports history', async ({
  page,
}) => {
  await page.goto('/components/button/');
  await page.evaluate(() => {
    (window as Window & { galleryMarker?: number }).galleryMarker = 123;
  });
  const sidebar = page.getByRole('navigation', { name: 'Component sections' });
  await sidebar
    .getByRole('button', { name: 'Dates & time', exact: true })
    .click();
  await sidebar
    .getByRole('link', { name: 'Calendar and dates', exact: true })
    .click();
  await expect(page).toHaveURL(/\/components\/calendar-and-dates\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Calendar and dates',
  );
  expect(
    await page.evaluate(
      () => (window as Window & { galleryMarker?: number }).galleryMarker,
    ),
  ).toBe(123);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button');
  expect(
    await page.evaluate(
      () => (window as Window & { galleryMarker?: number }).galleryMarker,
    ),
  ).toBe(123);
});

test('sidebar merges controls with the same destination and searches their aliases', async ({
  page,
}) => {
  await page.goto('/components/menus-and-toolbars/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  await expect(
    nav.getByRole('link', { name: 'Icon Toolbar', exact: true }),
  ).toBeVisible();
  const hrefs = await nav
    .locator('#catalog-nav-menus-toolbars a[data-component]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(1);
  expect(new Set(hrefs).size).toBe(hrefs.length);
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('MenuSeparator');
  const result = nav.getByRole('link', { name: 'Menu', exact: true });
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute('href', /^\/components\/menu\/$/);
});

test('sidebar places button types in one flat list with distinct outline icons', async ({
  page,
}) => {
  await page.goto('/components/button/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  const group = nav.getByRole('button', { name: 'Buttons', exact: true });
  const list = nav.locator('#catalog-nav-buttons');
  const links = list.locator(':scope > li > a');

  await expect(group).toHaveAttribute('aria-expanded', 'true');
  await expect(links).toHaveText([
    'Button',
    'Button Group',
    'Icon Button',
    'Toggle Button',
  ]);
  await expect(group.locator('.catalog-group-count')).toHaveText('4');
  await expect(list.locator('ul')).toHaveCount(0);
  await expect(links.first()).toHaveAttribute('aria-current', 'location');
  await expect(links.locator('svg[aria-hidden="true"]')).toHaveCount(4);
  const icons = await links
    .locator('svg path')
    .evaluateAll((paths) => paths.map((path) => path.getAttribute('d')));
  expect(new Set(icons).size).toBe(4);

  const search = page.getByRole('searchbox', { name: 'Find a component' });
  await search.fill('buttons');
  await expect(links).toHaveCount(4);
  await search.fill('icon button');
  await expect(links).toHaveText(['Icon Button']);
  await expect(group.locator('.catalog-group-count')).toHaveText('1');
  await links.first().click();
  await expect(page).toHaveURL(/\/components\/icon-button\/$/);
  await expect(links.first()).toHaveAttribute('aria-current', 'location');
});

test('sidebar does not repeat a control already named by its family', async ({
  page,
}) => {
  await page.goto('/components/command-palette/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  const family = nav.getByRole('link', {
    name: 'Command palette',
    exact: true,
  });
  await expect(family).toBeVisible();
  await expect(family).toHaveAttribute('data-controls', /CommandPalette/);
  await expect(
    nav.getByRole('link', { name: 'Command Palette', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('CommandPalette');
  await expect(family).toBeVisible();
});

test('sidebar merges singular and plural versions of the same control', async ({
  page,
}) => {
  await page.goto('/components/selection-controls/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  const chips = nav.getByRole('link', { name: 'Choice Chips', exact: true });
  await expect(chips).toBeVisible();
  await expect(chips).toHaveAttribute('data-controls', /ChoiceChip/);
  await expect(chips).toHaveAttribute('data-controls', /ChoiceChips/);
  await expect(
    nav.getByRole('link', { name: 'Choice Chip', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('ChoiceChip');
  const matching = nav
    .locator('[data-controls]')
    .filter({ hasText: /Choice Chip/ });
  await expect(matching).toHaveCount(1);
});

test('appearance configurator has a readable, interactive layout', async ({
  page,
}) => {
  await page.goto('/components/field-configurators/');
  const example = page.locator('#example-appearance-configurator');
  const control = example.locator('.rv-appearance-configurator');
  const switches = control.getByRole('switch');
  await expect(switches).toHaveCount(4);
  const bounds = await switches.evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, width: rect.width };
    }),
  );
  for (let i = 1; i < bounds.length; i++)
    expect(bounds[i].top).toBeGreaterThanOrEqual(bounds[i - 1].bottom);
  expect(bounds.every((rect) => rect.width >= 240)).toBe(true);
  const density = control.getByRole('combobox', { name: 'Density' });
  await density.click();
  await page.getByRole('option', { name: 'Compact', exact: true }).click();
  await expect(density).toContainText('Compact');
  const stripes = control.getByRole('switch', { name: 'Row stripes' });
  await stripes.click();
  await expect(stripes).toHaveAttribute('aria-checked', 'true');
  const reset = control.getByRole('button', { name: 'Reset', exact: true });
  await expect(reset).toHaveText('Reset');
  await reset.click();
  await expect(stripes).toHaveAttribute('aria-checked', 'false');
  await expect(density).toContainText('Comfortable');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test('highlighted input demonstrates live expression highlighting', async ({
  page,
}) => {
  await page.goto('/components/inputs-and-forms/');
  const example = page.locator('#example-highlighted-text-input');
  const input = example.getByRole('textbox', { name: 'Expression' });
  const highlight = example.locator('[data-part="highlight"]');
  await expect(highlight.locator('.highlighted-example-variable')).toHaveText(
    'value',
  );
  await expect(highlight.locator('.highlighted-example-number')).toHaveText(
    '100',
  );
  await input.fill('value > 250');
  await expect(highlight.locator('.highlighted-example-number')).toHaveText(
    '250',
  );
});

test('record navigation updates the current position', async ({ page }) => {
  await page.goto('/components/layout/');
  const nav = page.locator('#example-record-navigation .rv-record-navigation');
  const previous = nav.getByRole('button', { name: 'Previous record' });
  const next = nav.getByRole('button', { name: 'Next record' });
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(nav).toContainText('2 of 3');
});

test('metric progress row uses the shared progress bar', async ({ page }) => {
  await page.goto('/components/layout/');
  const row = page.locator(
    '#example-metric-progress-row .rv-metric-progress-row',
  );
  const bar = row.getByRole('progressbar', { name: 'Budget spent' });
  await expect(bar).toHaveClass(/rv-progress-bar/);
  await expect(bar).toHaveAttribute('aria-valuenow', '72');
  await expect(bar.locator('.rv-progress-bar__fill')).toHaveCSS('width', /px/);
  await expect(row).toHaveCSS('display', 'flex');
  await expect(row).toContainText('This quarter');
});

test('sidebar only links to relevant examples and uses matching headings', async ({
  page,
}) => {
  await page.goto('/components/menus-and-toolbars/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  for (const [name, id, route] of [
    ['Action Bar', 'bulk-file-actions', 'action-bar'],
    ['Icon Toolbar', 'zoom-and-pan-controls', 'icon-toolbar'],
  ]) {
    const link = nav.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', `/components/${route}/`);
    await link.click();
    await expect(page.locator(`#example-${id} h3`)).toHaveText(name);
  }
  for (const name of [
    'Svg Button',
    'Svg Icon',
    'Editor List',
    'Duration Draft',
    'Duration Field',
  ]) {
    await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
  }
});

test('field configurators and typography navigation match their examples', async ({
  page,
}) => {
  await page.goto('/components/field-configurators/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  const fieldGroup = nav.getByRole('link', {
    name: 'Field Group',
    exact: true,
  });
  await expect(fieldGroup).toBeVisible();
  await expect(nav.locator('a[href="/components/field-group/"]')).toHaveText(
    'Field Group',
  );
  await expect(
    page.locator('.catalog-section .catalog-example').first().locator('h3'),
  ).toHaveText('Field Group');
  await expect(fieldGroup).toHaveAttribute('href', '/components/field-group/');
  for (const name of ['Menus & toolbars', 'Inputs']) {
    await nav.getByRole('button', { name, exact: true }).click();
  }
  for (const name of ['Field Icon', 'Field Row', 'Filter Badge']) {
    await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
  }
  await expect(
    nav.getByRole('link', { name: 'Typography Controls', exact: true }),
  ).toHaveCount(1);
  await expect(
    nav.getByRole('link', { name: 'Formatting controls', exact: true }),
  ).toHaveCount(0);
  await expect(
    nav.getByRole('link', { name: 'Input', exact: true }),
  ).toHaveCount(0);
  await expect(
    nav.getByRole('link', { name: 'Chip', exact: true }),
  ).toHaveCount(0);
  await expect(
    nav.getByRole('link', { name: 'Search Action Bar', exact: true }),
  ).toBeVisible();
});

test('calendar starts with its calendar and weekly time grid has one navigation entry', async ({
  page,
}) => {
  await page.goto('/components/calendar-and-dates/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  await expect(
    page.locator('#calendar-and-dates .catalog-example').first(),
  ).toHaveId('example-calendar');
  await expect(
    nav.getByRole('link', { name: 'Calendar', exact: true }),
  ).toBeVisible();
  await expect(
    nav.getByRole('link', { name: 'Calendar Day', exact: true }),
  ).toHaveCount(0);
  await expect(
    nav.getByRole('link', { name: 'Weekly time grid', exact: true }),
  ).toBeVisible();
  await expect(
    nav.getByRole('link', { name: 'Time Grid', exact: true }),
  ).toHaveCount(0);
  for (const name of [
    'Activity Message',
    'Activity Timeline',
    'Assignee Picker',
    'Dialog Body',
    'Control Tooltip',
  ]) {
    await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
  }
});

test('sidebar gives independent controls a page and omits composition parts', async ({
  page,
}) => {
  await page.goto('/components/tabs-and-lists/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  await expect(
    nav.getByRole('link', { name: 'Listbox', exact: true }),
  ).toBeVisible();
  for (const name of ['Overlays', 'Data & charts', 'Dates & time']) {
    await nav.getByRole('button', { name, exact: true }).click();
  }
  await expect(
    nav.locator(
      'a[data-component][href^="/components/dialogs-and-floating-surfaces/"]',
    ),
  ).toHaveCount(0);
  await expect(
    nav.getByRole('link', { name: 'Tab Panel', exact: true }),
  ).toHaveCount(0);
  await expect(
    nav.locator('a[href$="#example-selectable-measures"]'),
  ).toHaveCount(0);
  await expect(
    nav.getByRole('link', { name: 'Dialog', exact: true }),
  ).toHaveAttribute('href', '/components/dialog/');
  await expect(
    nav.getByRole('link', { name: 'Date and Time Field', exact: true }),
  ).toHaveAttribute('href', '/components/date-time-field/');
  await expect(
    nav.getByRole('link', { name: 'Field Group', exact: true }),
  ).toBeVisible();
  const dates = nav.locator('#catalog-nav-dates-time');
  await expect(
    dates.getByRole('link', { name: 'Time Picker', exact: true }),
  ).toHaveAttribute('href', '/components/time-picker/');
  await expect(
    dates.getByRole('link', { name: 'Date & Time Picker', exact: true }),
  ).toHaveAttribute('href', '/components/date-and-time-picker/');
  await page
    .getByRole('searchbox', { name: 'Find a component' })
    .fill('date & time picker');
  await expect(
    dates.getByRole('link', { name: 'Date & Time Picker', exact: true }),
  ).toBeVisible();
});

test('sidebar example destinations exist and are not duplicated within a section', async ({
  page,
  request,
}) => {
  await page.goto('/components/button/');
  const nav = page.getByRole('navigation', { name: 'Component sections' });
  await expect(
    nav.getByRole('link', { name: 'Button Group', exact: true }),
  ).toBeVisible();
  for (const toggle of await nav.getByRole('button').all()) {
    if ((await toggle.getAttribute('aria-expanded')) === 'false')
      await toggle.click();
  }
  const groups = await nav
    .locator('.catalog-component-group')
    .evaluateAll((groups) =>
      groups.map((group) => {
        const links = [...group.querySelectorAll('a')];
        return {
          label: group.querySelector('.catalog-group-label')?.textContent,
          count: Number(
            group.querySelector('.catalog-group-count')?.textContent,
          ),
          directLinks: group.querySelectorAll('.catalog-group-entries > li > a')
            .length,
          totalLinks: links.length,
          labels: links.map((link) => link.textContent?.trim().toLowerCase()),
          icons: group.querySelectorAll('a svg[aria-hidden="true"]').length,
        };
      }),
    );
  for (const {
    label,
    count,
    directLinks,
    totalLinks,
    labels,
    icons,
  } of groups) {
    expect(directLinks, label).toBe(totalLinks);
    expect(count, label).toBe(totalLinks);
    expect(icons, label).toBe(totalLinks);
    expect(new Set(labels).size, label).toBe(totalLinks);
  }
  const links = await nav.locator('a[data-component]').evaluateAll((nodes) =>
    nodes.map((node) => ({
      label: node.textContent?.trim() ?? '',
      href: node.getAttribute('href') ?? '',
    })),
  );
  const destinations = new Set<string>();
  const byPage = new Map<string, typeof links>();
  for (const link of links) {
    expect(
      destinations.has(link.href),
      `duplicate destination for ${link.label}: ${link.href}`,
    ).toBe(false);
    destinations.add(link.href);
    const url = new URL(link.href, 'http://localhost');
    const id = url.pathname.split('/').filter(Boolean).at(-1);
    expect(
      url.hash || componentPages.some((entry) => entry.id === id),
      `${link.label} does not point to an example or dedicated page`,
    ).toBeTruthy();
    const entries = byPage.get(url.pathname) ?? [];
    entries.push(link);
    byPage.set(url.pathname, entries);
  }
  for (const [path, entries] of byPage) {
    const response = await request.get(path);
    expect(response.ok(), path).toBeTruthy();
    const html = await response.text();
    const ids = await page.evaluate(
      (documentText) =>
        Array.from(
          new DOMParser()
            .parseFromString(documentText, 'text/html')
            .querySelectorAll('[id]'),
          (node) => node.id,
        ),
      html,
    );
    for (const entry of entries) {
      const anchor = new URL(entry.href, 'http://localhost').hash.slice(1);
      const id = path.split('/').filter(Boolean).at(-1);
      const controls = componentPages.find((component) => component.id === id);
      const expectedIds = anchor
        ? [anchor]
        : (controls?.examples.map((example) => `example-${example}`) ?? []);
      expect(
        ids,
        `${entry.label} points to a missing example: ${entry.href}`,
      ).toEqual(expect.arrayContaining(expectedIds));
    }
  }
});
