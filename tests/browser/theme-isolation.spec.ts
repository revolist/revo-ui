import { expect, test } from '@playwright/test';
import { compile } from 'sass-embedded';
import { resolve } from 'node:path';

const css = compile(resolve(process.cwd(), 'package/styles.scss')).css;

test('standalone controls default to light while explicit scopes keep their scheme', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setContent(`
    <div id="outside" style="overflow:auto; width:50px; height:50px"><div style="height:200px"></div></div>
    <div id="unscoped" data-theme="dark"><input class="rv-control"></div>
    <div id="light" data-rv-color-scheme="light"><input class="rv-control"></div>
    <div id="dark" data-rv-color-scheme="dark"><input class="rv-control"></div>
  `);
  await page.addStyleTag({ content: css });
  const root = page.locator('html');
  const outside = page.locator('#outside');
  await expect(root).toHaveCSS('color-scheme', 'normal');
  await expect(outside).toHaveCSS('color-scheme', 'normal');
  await expect(page.locator('#light')).toHaveCSS('color-scheme', 'normal');
  await expect(page.locator('#dark')).toHaveCSS('color-scheme', 'normal');
  const lightControl = page.locator('#light input');
  const unscopedControl = page.locator('#unscoped input');
  await expect(lightControl).toHaveCSS('color-scheme', 'light');
  await expect(page.locator('#dark input')).toHaveCSS('color-scheme', 'dark');
  await expect(unscopedControl).toHaveCSS('color-scheme', 'light');
  const lightBackground = await lightControl.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await expect(unscopedControl).toHaveCSS('background-color', lightBackground);
  await root.evaluate((el) => el.classList.add('dark'));
  await expect(root).toHaveCSS('color-scheme', 'normal');
  await expect(unscopedControl).toHaveCSS('color-scheme', 'light');
  await root.evaluate((el) => {
    el.classList.remove('dark');
    el.setAttribute('data-rv-color-scheme', 'dark');
  });
  await expect(root).toHaveCSS('color-scheme', 'normal');
  await expect(outside).toHaveCSS('color-scheme', 'normal');
  await expect(unscopedControl).toHaveCSS('color-scheme', 'dark');
  await expect(lightControl).toHaveCSS('color-scheme', 'light');
});

test('styles feedback, dropdown tags and segmented switches by their nearest scope', async ({
  page,
}) => {
  const control =
    '<div class="rv-segmented-switch"><button class="rv-segmented-switch-item on">Selected</button></div>';
  await page.setContent(`
    <div id="dark" data-rv-color-scheme="dark">
      ${control}
      <section id="light" data-rv-color-scheme="light">${control}</section>
      <revo-grid id="grid">${control}</revo-grid>
      <div id="inline-feedback" class="rv-status-feedback"></div>
    </div>
    <div id="detached-feedback" data-rv-color-scheme="dark" class="rv-status-feedback"></div>
    <div id="light-feedback" data-rv-color-scheme="light" class="rv-status-feedback"></div>
  `);
  const dropdownCss = compile(
    resolve(process.cwd(), 'package/dropdown/editor-dropdown.style.scss'),
  ).css;
  await page.addStyleTag({ content: css + dropdownCss });
  const switchItem = (scope: string) =>
    page.locator(`${scope} > .rv-segmented-switch button`);
  const darkBorder = await switchItem('#dark').evaluate(
    (el) => getComputedStyle(el).borderTopColor,
  );
  expect(darkBorder).toBe('rgba(0, 0, 0, 0)');
  await expect(switchItem('#light')).not.toHaveCSS(
    'border-top-color',
    darkBorder,
  );
  await expect(switchItem('#grid')).not.toHaveCSS(
    'border-top-color',
    darkBorder,
  );

  const shadow = await page
    .locator('#inline-feedback')
    .evaluate((el) => getComputedStyle(el).boxShadow);
  await expect(page.locator('#detached-feedback')).toHaveCSS(
    'box-shadow',
    shadow,
  );
  await expect(page.locator('#light-feedback')).not.toHaveCSS(
    'box-shadow',
    shadow,
  );

  await page
    .locator('html')
    .evaluate((el) => el.setAttribute('data-rv-color-scheme', 'dark'));
  const tagColor = '--rv-dropdown-container-tag-background';
  const darkTag = await page
    .locator('#dark')
    .evaluate(
      (el, token) => getComputedStyle(el).getPropertyValue(token),
      tagColor,
    );
  await expect(page.locator('html')).toHaveCSS(tagColor, darkTag);
  await page
    .locator('#grid')
    .evaluate((el) => el.setAttribute('data-rg-theme-scheme', 'dark'));
  await expect(page.locator('#grid')).toHaveCSS(tagColor, darkTag);
  await page.locator('#grid').evaluate((el) => {
    el.setAttribute('theme', 'darkCompact');
    el.setAttribute('data-rg-theme-scheme', 'light');
  });
  await expect(page.locator('#grid')).not.toHaveCSS(tagColor, darkTag);
});
