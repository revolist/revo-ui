import { expect, test } from '@playwright/test';
import { compile } from 'sass-embedded';
import { resolve } from 'node:path';

const css = compile(resolve(process.cwd(), 'package/styles.scss')).css;

test('theme tokens ignore the OS and page markers and keep the host color scheme', async ({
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
  await expect(page.locator('#light input')).toHaveCSS('color-scheme', 'light');
  await expect(page.locator('#dark input')).toHaveCSS('color-scheme', 'dark');
  // Neither the OS preference nor an ancestor `data-theme` defines tokens.
  await expect(page.locator('#unscoped')).toHaveCSS('--rv-ui-color-scheme', '');
  await root.evaluate((el) => el.classList.add('dark'));
  await expect(root).toHaveCSS('color-scheme', 'normal');
  await expect(root).toHaveCSS('--rv-ui-color-scheme', '');
  await root.evaluate((el) => {
    el.classList.remove('dark');
    el.setAttribute('data-rv-color-scheme', 'dark');
  });
  await expect(root).toHaveCSS('color-scheme', 'normal');
  await expect(outside).toHaveCSS('color-scheme', 'normal');
  await expect(root).toHaveCSS('--rv-ui-color-scheme', 'dark');
});
