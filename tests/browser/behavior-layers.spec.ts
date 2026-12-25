import { expect, test } from '@playwright/test';

test('nested top-layer surfaces restore focus in order and ignore held Escape', async ({
  page,
}) => {
  // Load the source through Vite and exercise native top-layer behavior.
  await page.goto('http://127.0.0.1:4180/');
  await page.evaluate(async () => {
    const surfaces = '/package/surfaces.tsx';
    const editorPopup = '/package/core/editor-popup.tsx';
    const [{ DialogController, PopoverController }, { mountEditorPopup }] =
      await Promise.all([import(surfaces), import(editorPopup)]);
    const opener = document.body.appendChild(document.createElement('button'));
    opener.textContent = 'Open test dialog';
    opener.focus();
    const dialog = new DialogController(document).open({
      title: 'Outer fixture',
      closeLabel: 'Close outer',
    });
    const trigger = dialog.body.appendChild(document.createElement('button'));
    trigger.textContent = 'Open test editor';
    await Promise.resolve();
    const editor = mountEditorPopup(trigger, () => 'Editor surface', {
      label: 'Editor fixture',
    });
    const popupTrigger = editor.element.appendChild(
      document.createElement('button'),
    );
    popupTrigger.textContent = 'Open test popover';
    const content = document.createElement('div');
    const action = content.appendChild(document.createElement('button'));
    action.textContent = 'Popover action';
    new PopoverController().open({ anchor: popupTrigger, content });
    action.focus();
  });

  const dialog = page.getByRole('dialog', { name: 'Outer fixture' });
  const editor = page.getByRole('dialog', { name: 'Editor fixture' });
  const popup = page.getByRole('button', { name: 'Popover action' });
  await expect(popup).toBeFocused();
  await page.keyboard.down('Escape');
  await expect(popup).toHaveCount(0);
  await expect(
    editor.getByRole('button', { name: 'Open test popover' }),
  ).toBeFocused();
  await page.keyboard.down('Escape');
  await expect(editor).toBeVisible();
  await page.keyboard.up('Escape');
  await page.keyboard.press('Escape');
  await expect(editor).toHaveCount(0);
  await expect(
    dialog.getByRole('button', { name: 'Open test editor' }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Open test dialog' }),
  ).toBeFocused();
});
