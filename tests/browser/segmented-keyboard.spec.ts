import { expect, test } from '@playwright/test';

test('RTL segmentation skips a disabled item and requests one controlled change', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4180/tests/browser/fixtures/popup-layers/');
  await page.evaluate(async () => {
    const file = '/package/segmented-switch/index.tsx';
    const preact = '/package/preact-mount.ts';
    const [{ SegmentedSwitch }, { renderPreactInto }] = await Promise.all([
      import(file),
      import(preact),
    ]);
    const host = document.createElement('main');
    host.dir = 'rtl';
    document.body.replaceChildren(host);
    const status = document.createElement('output');
    status.setAttribute('aria-label', 'Change requests');
    document.body.append(status);
    let count = 0;
    renderPreactInto(
      host,
      SegmentedSwitch({
        value: 'first',
        options: [
          { value: 'first', label: 'First' },
          { value: 'disabled', label: 'Disabled', disabled: true },
          { value: 'third', label: 'Third' },
          { value: 'last', label: 'Last' },
        ],
        onChange(value: string, _option: unknown, event: KeyboardEvent) {
          status.textContent = `${++count} ${value} ${event.key}`;
        },
      }),
    );
  });

  const first = page.getByRole('tab', { name: 'First' });
  const third = page.getByRole('tab', { name: 'Third' });
  const changes = page.getByRole('status', { name: 'Change requests' });

  await first.focus();
  await first.dispatchEvent('keydown', {
    key: 'ArrowLeft',
    ctrlKey: true,
    bubbles: true,
  });
  await first.dispatchEvent('keydown', {
    key: 'ArrowLeft',
    isComposing: true,
    bubbles: true,
  });
  await expect(first).toBeFocused();
  await expect(changes).toBeEmpty();

  await page.keyboard.press('ArrowLeft');
  await expect(third).toBeFocused();
  await expect(changes).toHaveText('1 third ArrowLeft');
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await expect(third).toHaveAttribute('aria-selected', 'false');
});
