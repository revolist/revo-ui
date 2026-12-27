import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('http://127.0.0.1:4180/tests/browser/fixtures/popup-layers/');
});

for (const focusTarget of ['trigger', 'content']) {
  test(`nested top-layer surfaces unwind with focus on the ${focusTarget}`, async ({
    page,
  }) => {
    await page.evaluate(async (focusTarget) => {
      const surfaces = '/package/surfaces.tsx';
      const editorPopup = '/package/core/editor-popup.tsx';
      const [{ DialogController, PopoverController }, { mountEditorPopup }] =
        await Promise.all([import(surfaces), import(editorPopup)]);
      const opener = document.body.appendChild(
        document.createElement('button'),
      );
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
      (focusTarget === 'trigger' ? popupTrigger : action).focus();
    }, focusTarget);

    const dialog = page.getByRole('dialog', { name: 'Outer fixture' });
    const editor = page.getByRole('dialog', { name: 'Editor fixture' });
    const popup = page.getByRole('button', { name: 'Popover action' });
    const focused =
      focusTarget === 'trigger'
        ? editor.getByRole('button', { name: 'Open test popover' })
        : popup;
    await expect(focused).toBeFocused();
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
}

test('editor gives a draft input the first opportunity to handle Escape', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const moduleUrl = '/package/core/editor-popup.tsx';
    const { mountEditorPopup } = await import(moduleUrl);
    const anchor = document.body.appendChild(document.createElement('button'));
    anchor.textContent = 'Open draft';
    const editor = mountEditorPopup(anchor, () => 'Editor', {
      label: 'Draft editor',
    });
    const input = editor.element.appendChild(document.createElement('input'));
    input.setAttribute('aria-label', 'Draft value');
    input.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          input.value = 'Suggestion dismissed';
        }
      },
      { once: true },
    );
    input.focus();
  });

  const editor = page.getByRole('dialog', { name: 'Draft editor' });
  const input = editor.getByRole('textbox', { name: 'Draft value' });
  await expect(input).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('Suggestion dismissed');
  await expect(input).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(editor).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open draft' })).toBeFocused();
});

test('native child dialog, editor and native parent close on successive Escapes', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const moduleUrl = '/package/core/editor-popup.tsx';
    const { mountEditorPopup } = await import(moduleUrl);
    const parent = document.body.appendChild(document.createElement('dialog'));
    parent.setAttribute('aria-label', 'Native parent');
    const anchor = parent.appendChild(document.createElement('button'));
    anchor.textContent = 'Open native editor';
    parent.showModal();
    const editor = mountEditorPopup(anchor, () => 'Editor', {
      label: 'Native editor',
    });
    const input = editor.element.appendChild(document.createElement('input'));
    input.setAttribute('aria-label', 'Native draft');
    input.focus();
    const child = editor.element.appendChild(document.createElement('dialog'));
    child.setAttribute('aria-label', 'Native child');
    child.appendChild(document.createElement('button')).textContent = 'Confirm';
    child.showModal();
  });

  const parent = page.getByRole('dialog', { name: 'Native parent' });
  const editor = page.getByRole('dialog', { name: 'Native editor' });
  const child = page.getByRole('dialog', { name: 'Native child' });
  await expect(child.getByRole('button')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(child).toBeHidden();
  await expect(editor.getByRole('textbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(editor).toHaveCount(0);
  await expect(parent.getByRole('button')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(parent).toBeHidden();
});

test('editor preserves focus moved by its onClose callback', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const moduleUrl = '/package/core/editor-popup.tsx';
    const { mountEditorPopup } = await import(moduleUrl);
    const anchor = document.body.appendChild(document.createElement('button'));
    anchor.textContent = 'Open editor';
    const next = document.body.appendChild(document.createElement('button'));
    next.textContent = 'Next application step';
    anchor.focus();
    const editor = mountEditorPopup(anchor, () => 'Editor', {
      label: 'Application editor',
      onClose: () => next.focus(),
    });
    const input = editor.element.appendChild(document.createElement('input'));
    input.setAttribute('aria-label', 'Application draft');
    input.focus();
  });

  const editor = page.getByRole('dialog', { name: 'Application editor' });
  await expect(editor.getByRole('textbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(editor).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Next application step' }),
  ).toBeFocused();
});

test('popover leaves Escape to an unrelated native dialog', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const moduleUrl = '/package/surfaces.tsx';
    const { PopoverController } = await import(moduleUrl);
    const anchor = document.body.appendChild(document.createElement('button'));
    anchor.textContent = 'Open extra actions';
    const content = document.createElement('div');
    content.appendChild(document.createElement('button')).textContent =
      'Extra popup action';
    new PopoverController().open({ anchor, content });

    const dialog = document.body.appendChild(document.createElement('dialog'));
    dialog.setAttribute('aria-label', 'Unrelated modal');
    dialog.appendChild(document.createElement('button')).textContent =
      'Confirm modal';
    dialog.showModal();
  });

  const dialog = page.getByRole('dialog', { name: 'Unrelated modal' });
  const action = page.getByRole('button', { name: 'Extra popup action' });
  await expect(dialog.getByRole('button')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(action).toBeVisible();
  await action.focus();
  await page.keyboard.press('Escape');
  await expect(action).toHaveCount(0);
});

test('popover preserves focus moved by an accepted dismissal callback', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const moduleUrl = '/package/surfaces.tsx';
    const { PopoverController } = await import(moduleUrl);
    const anchor = document.body.appendChild(document.createElement('button'));
    anchor.textContent = 'Open popup';
    const next = document.body.appendChild(document.createElement('button'));
    next.textContent = 'Next application action';
    const content = document.createElement('div');
    const action = content.appendChild(document.createElement('button'));
    action.textContent = 'Popup action';
    new PopoverController().open({
      anchor,
      content,
      onBeforeDismiss: () => next.focus(),
    });
    action.focus();
  });

  const action = page.getByRole('button', {
    name: 'Popup action',
    exact: true,
  });
  await expect(action).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(action).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Next application action' }),
  ).toBeFocused();
});

test('editor retains its draft when the application claims an outside press', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const editorPopup = '/package/core/editor-popup.tsx';
    const { mountEditorPopup } = await import(editorPopup);
    const anchor = document.body.appendChild(document.createElement('button'));
    anchor.textContent = 'Open draft';
    const external = document.body.appendChild(
      document.createElement('button'),
    );
    external.textContent = 'External command';
    document.addEventListener(
      'pointerdown',
      (event) => {
        event.preventDefault();
      },
      { capture: true, once: true },
    );
    const input = document.createElement('input');
    input.setAttribute('aria-label', 'Draft value');
    const editor = mountEditorPopup(anchor, () => 'Editor surface', {
      label: 'Protected draft',
    });
    editor.element.append(input);
  });
  const external = page.getByRole('button', { name: 'External command' });
  const draft = page.getByRole('textbox', { name: 'Draft value' });
  await draft.fill('Unsaved text');

  await external.click();
  await expect(draft).toHaveValue('Unsaved text');

  await external.click();
  await expect(draft).toHaveCount(0);
});

test('commits multi-lookup once on the same press outside editor and option list', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const moduleUrl = '/tests/browser/fixtures/popup-layers/lookup.tsx';
    const { mountLookup } = await import(moduleUrl);
    mountLookup();
  });
  const editor = page.getByRole('dialog', { name: 'Lookup' });
  const outside = page.getByRole('button', { name: 'Outside' });
  await editor.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Two', exact: true }).click();
  await expect(editor).toBeVisible();
  await expect(
    page.getByRole('option', { name: 'Two', exact: true }),
  ).toBeVisible();
  await expect(outside).not.toHaveAttribute('data-commits');
  await outside.click();
  await expect(editor).toHaveCount(0);
  await expect(outside).toHaveAttribute('data-commits', '[[1,2]]');
});

test('ordinary dropdown retains its public onClose callback and one-layer dismissal', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const moduleUrl = '/tests/browser/fixtures/popup-layers/lookup.tsx';
    const { mountOrdinaryDropdown } = await import(moduleUrl);
    mountOrdinaryDropdown();
  });
  const editor = page.getByRole('dialog', { name: 'Ordinary editor' });
  const outside = page.getByRole('button', { name: 'Outside' });
  const combo = editor.getByRole('combobox');
  await combo.click();
  await expect(
    page.getByRole('option', { name: 'Two', exact: true }),
  ).toBeVisible();
  await editor.getByRole('button', { name: 'Inside editor' }).click();
  await expect(outside).toHaveAttribute('data-closes', '["dropdown:false"]');
  await expect(editor).toBeVisible();
  await combo.click();
  await expect(
    page.getByRole('option', { name: 'Two', exact: true }),
  ).toBeVisible();
  await outside.click();
  await expect(outside).toHaveAttribute(
    'data-closes',
    '["dropdown:false","dropdown:false"]',
  );
  await expect(editor).toBeVisible();
  await outside.click();
  await expect(outside).toHaveAttribute(
    'data-closes',
    '["dropdown:false","dropdown:false","editor"]',
  );
  await expect(editor).toHaveCount(0);
});
