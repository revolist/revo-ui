import { expect, type Locator } from '@playwright/test';

/** Select through the same trigger/listbox interaction used by a person. */
export async function chooseOption(
  control: Locator,
  label: string,
): Promise<void> {
  const options = control
    .page()
    .getByRole('button', { name: 'More gallery options', exact: true });
  // A prerendered header can be replaced while its mobile disclosure mounts.
  // Retry opening the disclosure rather than waiting forever on a hidden role.
  await expect(async () => {
    if (await options.isVisible()) {
      // The media-query state follows the viewport change on the next render.
      await expect(options).toHaveAttribute('aria-expanded', /^(true|false)$/);
      if ((await options.getAttribute('aria-expanded')) === 'false') {
        // Closing disclosure motion briefly leaves its controls visible.
        await expect(
          control.page().locator('.gallery-settings-content'),
        ).toBeHidden();
        if (!(await control.isVisible())) {
          await options.click();
          await expect(options).toHaveAttribute('aria-expanded', 'true');
        }
      }
    }
    expect(await control.isVisible()).toBe(true);
  }).toPass({ timeout: 5000 });
  if (
    (await control.getAttribute('aria-label')) === 'Theme' &&
    (await control.getAttribute('aria-pressed')) !== null
  ) {
    if (
      ((await control.getAttribute('aria-pressed')) === 'true') !==
      (label.toLowerCase() === 'dark')
    )
      await control.click();
    return;
  }
  if ((await control.getAttribute('aria-expanded')) !== 'true')
    await control.press('Enter');
  await expect(control).toHaveAttribute('aria-controls', /.+/);
  const listId = await control.getAttribute('aria-controls');
  if (!listId) throw new Error('Dropdown did not expose its listbox');
  const list = control.page().locator(`[id="${listId}"]`);
  const option = list.getByRole('option', { name: label, exact: true });
  await scrollUntilRendered(list, label);
  const selected = await option.getAttribute('aria-selected');
  if (
    (await control.getAttribute('aria-label')) === 'Component' &&
    selected === 'true'
  ) {
    const values = JSON.parse(
      (await control.getAttribute('data-value')) ?? '[]',
    );
    if (Array.isArray(values) && values.length > 1) {
      await option.click();
      // Clicking scrolls the row into view, which can move others away.
      await scrollUntilRendered(list, label);
      await expect(option).toHaveAttribute('aria-selected', 'false');
      await scrollUntilRendered(list, label);
      await option.click();
    }
  } else {
    await option.click();
  }
  if ((await control.getAttribute('aria-expanded')) === 'true')
    await control.press('Escape');
}

/**
 * Long lists render only the rows in view, so scroll the list, a page at a
 * time, until the option exists, as a user would. The search runs in the
 * page, one frame per page, so a long catalog stays quick.
 */
async function scrollUntilRendered(list: Locator, label: string) {
  await list.evaluate(async (element, name) => {
    const rendered = () =>
      Array.from(element.querySelectorAll('[role="option"]')).some(
        (option) =>
          (
            option.getAttribute('aria-label') ??
            option.textContent ??
            ''
          ).trim() === name,
      );
    if (rendered()) {
      return;
    }
    element.scrollTop = 0;
    for (let page = 0; page < 500 && !rendered(); page++) {
      await new Promise(requestAnimationFrame);
      if (rendered()) {
        return;
      }
      const before = element.scrollTop;
      element.scrollTop += Math.max(element.clientHeight - 20, 20);
      if (element.scrollTop === before) {
        return;
      }
    }
  }, label);
}
