import { expect, test } from '@playwright/test';

test('a keyboard driver distinguishes broken navigation in a closed shadow root', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4180/tests/browser/fixtures/popup-layers/');
  await page.exposeFunction('toolkitPress', (key: string) =>
    page.keyboard.press(key),
  );
  const check = await page.evaluateHandle(async () => {
    const file = '/package/testing/index.ts';
    const { checkKeyboardNavigation } = await import(file);
    const host = document.createElement('main');
    document.body.replaceChildren(host);
    const root = host.attachShadow({ mode: 'closed' });
    const first = root.appendChild(document.createElement('button'));
    const next = root.appendChild(document.createElement('button'));
    next.textContent = 'Next control';
    return async (working: boolean) => {
      first.focus();
      first.onkeydown = working ? () => next.focus() : null;
      const driver = (
        globalThis as typeof globalThis & {
          toolkitPress: (key: string) => Promise<void>;
        }
      ).toolkitPress;
      try {
        await checkKeyboardNavigation(document, driver, [
          { key: 'ArrowDown', focus: () => next },
        ]);
        return undefined;
      } catch (error) {
        return (error as Error).message;
      }
    };
  });

  expect(await check.evaluate((verify) => verify(false))).toContain(
    'Unexpected focus after ArrowDown',
  );
  expect(await check.evaluate((verify) => verify(true))).toBeUndefined();
});
