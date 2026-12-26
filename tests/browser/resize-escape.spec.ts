import { expect, test } from '@playwright/test';

test('Escape releases a focused resize before dismissing its popup', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4180/tests/browser/fixtures/popup-layers/');
  await page.evaluate(async () => {
    const file = '/package/behaviors/index.ts';
    const { attachResizeHandle, PopoverController } = await import(file);
    const anchor = document.createElement('button');
    anchor.textContent = 'Open resizer';
    const status = document.createElement('output');
    status.setAttribute('aria-label', 'Resize changes');
    document.body.replaceChildren(anchor, status);

    const popup = new PopoverController();
    const content = document.createElement('div');
    const handle = content.appendChild(document.createElement('div'));
    handle.style.cssText = 'width: 20px; height: 40px; background: gray;';
    let changeCount = 0;
    const dispose = attachResizeHandle(handle, {
      label: 'Column width',
      value: 100,
      onChange: () => changeCount++,
      onResize(value: number, details: { source: string }) {
        status.textContent = `${changeCount} ${value} ${details.source}`;
      },
    });
    popup.open({ anchor, content, onClose: dispose });
  });

  const handle = page.getByRole('separator', { name: 'Column width' });
  const changes = page.getByRole('status', { name: 'Resize changes' });
  const box = (await handle.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y);
  await expect(changes).toHaveText('1 120 pointer');

  await page.keyboard.press('Escape');
  await expect(handle).toBeFocused();
  await page.mouse.move(x + 40, y);
  await page.mouse.up();
  await expect(changes).toHaveText('1 120 pointer');

  await page.keyboard.press('Escape');
  await expect(handle).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Open resizer' }),
  ).toBeFocused();
});
