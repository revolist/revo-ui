import { expect, test } from '@playwright/test';

for (const mode of ['open', 'closed'] as const) {
  test(`focus recovery yields to Tab inside a ${mode} shadow root`, async ({
    page,
  }) => {
    await page.goto(
      'http://127.0.0.1:4180/tests/browser/fixtures/popup-layers/',
    );
    const finish = await page.evaluateHandle(async (mode) => {
      const file = '/package/behaviors/focus-recovery.ts';
      const { createFocusRecovery } = await import(file);
      const host = document.createElement('div');
      document.body.replaceChildren(host);
      const root = host.attachShadow({ mode });
      const first = root.appendChild(document.createElement('input'));
      const other = root.appendChild(document.createElement('input'));
      first.focus();
      const focus = createFocusRecovery(
        mode === 'open' ? document : root,
        () => {},
      );
      focus.request('deferred');
      return () => {
        const tabMoved = root.activeElement === other;
        const late = root.appendChild(document.createElement('button'));
        focus.bind('deferred', late);
        focus.destroy();
        return { tabMoved, focusStayed: root.activeElement === other };
      };
    }, mode);
    await page.keyboard.press('Tab');
    expect(await finish.evaluate((mount) => mount())).toEqual({
      tabMoved: true,
      focusStayed: true,
    });
  });
}

test('retries in the mount lifecycle without scrolling the page', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4180/tests/browser/fixtures/popup-layers/');
  expect(
    await page.evaluate(async () => {
      const file = '/package/behaviors/focus-recovery.ts';
      const { createFocusRecovery } = await import(file);
      document.body.replaceChildren();
      const target = document.createElement('button');
      target.style.marginTop = '3000px';
      const focus = createFocusRecovery(document, () => {
        focus.bind('last', target);
      });
      focus.request('last');
      document.body.append(target);
      focus.refresh();
      const result = {
        focused: document.activeElement === target,
        scroll: window.scrollY,
      };
      focus.destroy();
      return result;
    }),
  ).toEqual({ focused: true, scroll: 0 });
});
