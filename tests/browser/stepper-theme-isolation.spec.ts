import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`independent and nested stepper themes stay scoped in ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('revo-ui-theme', value),
      theme,
    );
    await page.goto('/components/stepper/');
    const outer = page.getByRole('navigation', {
      name: 'Launch phases',
      exact: true,
    });
    const inner = page
      .getByRole('navigation', { name: 'Prepare tasks', exact: true })
      .first();
    const other = page.getByRole('navigation', {
      name: 'Workflow dots',
      exact: true,
    });
    await outer.evaluate((node) =>
      node.parentElement!.style.setProperty('--rv-ui-accent', '#6d28d9'),
    );
    await inner.evaluate((node) =>
      node.parentElement!.style.setProperty('--rv-ui-accent', '#d97706'),
    );
    await other.evaluate((node) =>
      node.parentElement!.style.setProperty('--rv-ui-accent', '#0369a1'),
    );
    const marker = (nav: typeof outer) =>
      nav.locator(
        ':scope > ol > li[data-state="current"] > button > [data-part="indicator"]',
      );
    await expect(marker(outer)).toHaveCSS(
      'background-color',
      'rgb(109, 40, 217)',
    );
    await expect(marker(inner)).toHaveCSS(
      'background-color',
      'rgb(217, 119, 6)',
    );
    await expect(marker(other)).toHaveCSS(
      'background-color',
      'rgb(3, 105, 161)',
    );
    const first = inner.getByRole('button', { name: /Confirm scope/ });
    await outer
      .locator(':scope > ol > li[data-state="current"] > button')
      .focus();
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(
      inner.getByRole('button', { name: /Assign owner/ }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      inner.getByRole('button', { name: /Assign owner/ }),
    ).toHaveAttribute('aria-current', 'step');
    await expect(
      outer.getByRole('button', { name: /Prepare/ }),
    ).toHaveAttribute('aria-current', 'step');
    await expect(other.getByRole('button', { name: /Review/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
    await expect(marker(other)).toHaveCSS(
      'background-color',
      'rgb(3, 105, 161)',
    );
  });
}
