import { expect, test, type Page } from '@playwright/test';
import { build } from 'esbuild';
import { compileAsync } from 'sass-embedded';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const long = 'Customer lifetime value, projected across all sales regions';
let css: string;
let script: string;

test.beforeAll(async () => {
  css = (
    await Promise.all(
      ['dropdown/editor-dropdown.style.scss', 'styles.scss'].map((path) =>
        compileAsync(resolve(root, 'package', path)),
      ),
    )
  )
    .map((result) => result.css)
    .join('\n');
  const source = `
    import { h, render } from 'preact';
    import { Dropdown } from './package/dropdown/index.tsx';
    const options = ${JSON.stringify([
      { value: 'long', label: long },
      { value: 'short', label: 'Name' },
      ...['Ann', 'Bob', 'Cid', 'Dee', 'Eve', 'Fay'].map((name) => ({
        value: name,
        label: name,
      })),
    ])};
    window.mountDropdown = (value, overflowTooltip, config = {}) =>
      render(
        h(Dropdown, {
          source: options,
          value,
          className: 'rv-select',
          config: { ariaLabel: 'Field', overflowTooltip, ...config },
        }),
        document.getElementById('field'),
      );
  `;
  const result = await build({
    stdin: { contents: source, resolveDir: root, loader: 'tsx' },
    bundle: true,
    write: false,
    format: 'iife',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    loader: { '.scss': 'empty', '.svg': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  });
  script = result.outputFiles[0].text;
});

async function mount(
  page: Page,
  value: string | string[],
  overflowTooltip: boolean,
  config: Record<string, unknown> = {},
) {
  await page.setContent(
    '<style>body{margin:16px;font-family:system-ui,sans-serif}#field{width:180px;height:36px}</style><button id="before">Before</button><div id="field"></div><p id="hint">Pick a field</p>',
  );
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: script });
  await page.evaluate(
    ([value, overflow, options]) =>
      (
        window as unknown as {
          mountDropdown: (
            value: string | string[],
            overflow: boolean,
            config: Record<string, unknown>,
          ) => void;
        }
      ).mountDropdown(value, overflow, options),
    [value, overflowTooltip, config] as const,
  );
  return page.getByRole('combobox', { name: 'Field' });
}

test('a cut-off label shows in a dismissible, hoverable tooltip', async ({
  page,
}) => {
  const trigger = await mount(page, 'long', true);
  const label = page.locator('.selected-value > span');
  await expect(label).toHaveCSS('text-overflow', 'ellipsis');
  expect(
    await label.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    ),
  ).toBe(true);

  // Keyboard: focus from the previous control reveals it at once.
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(trigger).toBeFocused();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toHaveText(long);
  await expect(trigger).toHaveAttribute(
    'aria-describedby',
    (await tooltip.getAttribute('id'))!,
  );
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');

  // Pointer: it stays while the pointer moves from the trigger onto it.
  await page.locator('#before').focus();
  await trigger.hover();
  await expect(tooltip).toHaveText(long);
  const box = (await tooltip.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
    steps: 8,
  });
  await page.waitForTimeout(400);
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
});

test('a label that fits shows no tooltip', async ({ page }) => {
  const trigger = await mount(page, 'short', true);
  await trigger.focus();
  await trigger.hover();
  await page.waitForTimeout(900);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('a cut-off label shows no tooltip while the option is off', async ({
  page,
}) => {
  const trigger = await mount(page, 'long', false);
  await trigger.focus();
  await trigger.hover();
  await page.waitForTimeout(900);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(trigger).not.toHaveAttribute('aria-describedby');
});

test('an editable field that has focus is described by the tooltip', async ({
  page,
}) => {
  const field = await mount(page, 'long', true, {
    autocomplete: true,
    ariaDescribedBy: 'hint',
  });
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toHaveText(long);
  // The host's description stays; the tooltip's is added beside it.
  const id = (await tooltip.getAttribute('id'))!;
  await expect(field).toHaveAttribute('aria-describedby', `hint ${id}`);
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
  await expect(field).toHaveAttribute('aria-describedby', 'hint');
});

test('tags that scroll sideways without an ellipsis show no tooltip', async ({
  page,
}) => {
  const trigger = await mount(
    page,
    ['Ann', 'Bob', 'Cid', 'Dee', 'Eve', 'Fay'],
    true,
    { multiSelect: true },
  );
  const tags = page.locator('.selected-values');
  expect(
    await tags.evaluate((element) => element.scrollWidth > element.clientWidth),
  ).toBe(true);
  await trigger.focus();
  await trigger.hover();
  await page.waitForTimeout(900);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});
