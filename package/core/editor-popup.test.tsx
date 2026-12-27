import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { mountEditorPopup } from './editor-popup';
import { LookupField } from '../dropdown/lookup-field';
import { registerDismissalLayer } from './dismissal-layer';
let close: (() => void) | undefined;
it('preserves anchor direction when portalled outside its styled owner', () => {
  const owner = document.createElement('div'),
    anchor = document.createElement('button');
  anchor.style.direction = 'rtl';
  owner.append(anchor);
  document.body.append(owner);
  act(() => {
    close = mountEditorPopup(anchor, () => <input />, { label: 'Time' }).close;
  });
  expect(
    document.querySelector<HTMLElement>('.rv-editor-popup')?.style.direction,
  ).toBe('rtl');
});
afterEach(() => {
  act(() => close?.());
  document.body.replaceChildren();
});
it('disposes on virtualized-anchor removal and invokes cancellation exactly once', async () => {
  const anchor = document.createElement('button');
  document.body.append(anchor);
  const cancelled = vi.fn();
  act(() => {
    close = mountEditorPopup(
      anchor,
      (dismiss) => <button onClick={dismiss}>Cancel</button>,
      { label: 'Test', onClose: cancelled },
    ).close;
  });
  await act(async () => {
    anchor.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(cancelled).toHaveBeenCalledTimes(1);
});
it('cancels when a live grid becomes unavailable', async () => {
  const grid = document.createElement('revo-grid');
  const anchor = document.createElement('button');
  grid.append(anchor);
  document.body.append(grid);
  let available = true;
  act(() => {
    close = mountEditorPopup(anchor, () => <input />, {
      label: 'Test',
      isAvailable: () => available,
    }).close;
  });
  await act(async () => {
    available = false;
    grid.setAttribute('readonly', '');
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(document.querySelector('[role="dialog"]')).toBeNull();
});
it('keeps nested calendars within their owning dialog and restores focus', () => {
  const dialog = document.createElement('div');
  dialog.setAttribute('role', 'dialog');
  const anchor = document.createElement('button');
  dialog.append(anchor);
  document.body.append(dialog);
  act(() => {
    close = mountEditorPopup(anchor, () => <input />, {
      label: 'Calendar',
    }).close;
  });
  expect(dialog.querySelector('.rv-editor-popup')).toBeTruthy();
  act(() => close?.());
  expect(document.activeElement).toBe(anchor);
});
it('follows sibling grid viewport scrolling and ignores unrelated scrolling', () => {
  const grid = document.createElement('revo-grid'),
    viewport = document.createElement('div'),
    anchor = document.createElement('button');
  grid.append(viewport, anchor);
  document.body.append(grid);
  act(() => {
    close = mountEditorPopup(anchor, () => <input />, {
      label: 'Calendar',
    }).close;
  });
  act(() => viewport.dispatchEvent(new Event('scroll')));
  expect(document.querySelector('.rv-editor-popup')).toBeTruthy();
  const unrelated = document.createElement('div');
  document.body.append(unrelated);
  act(() => unrelated.dispatchEvent(new Event('scroll')));
  expect(document.querySelector('.rv-editor-popup')).toBeTruthy();
});
it('keeps editing keys local without preventing native input and retains Escape dismissal', () => {
  const anchor = document.createElement('button');
  document.body.append(anchor);
  const keydown = vi.fn(),
    keyup = vi.fn();
  document.addEventListener('keydown', keydown);
  document.addEventListener('keyup', keyup);
  try {
    act(() => {
      close = mountEditorPopup(anchor, () => <textarea />, {
        label: 'Text',
      }).close;
    });
    const input = document.querySelector('textarea')!;
    const letter = new KeyboardEvent('keydown', {
      key: 'a',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(letter);
    input.dispatchEvent(
      new KeyboardEvent('keyup', { key: 'a', bubbles: true }),
    );
    expect(letter.defaultPrevented).toBe(false);
    expect(keydown).not.toHaveBeenCalled();
    expect(keyup).not.toHaveBeenCalled();
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    expect(document.querySelector('.rv-editor-popup')).toBeNull();
  } finally {
    document.removeEventListener('keydown', keydown);
    document.removeEventListener('keyup', keyup);
  }
});

it('unwinds a portalled popover, editor and dialog one Escape at a time', async () => {
  const { DialogController, PopoverController } = await import('../surfaces');
  const { checkPopupOwnership } = await import('../testing');
  const trigger = document.body.appendChild(document.createElement('button'));
  trigger.focus();
  const owner = new DialogController(document);
  const dialog = owner.open({ title: 'Outer', closeLabel: 'Close' });
  const editorTrigger = dialog.body.appendChild(
    document.createElement('button'),
  );
  await Promise.resolve();
  const editor = mountEditorPopup(
    editorTrigger,
    () => <button>Choose</button>,
    { label: 'Editor' },
  );
  const innerTrigger = editor.element.querySelector('button')!;
  const inner = new PopoverController();
  const content = document.createElement('div');
  const choice = content.appendChild(document.createElement('button'));
  inner.open({ anchor: innerTrigger, content });
  choice.focus();

  try {
    await checkPopupOwnership({
      document,
      press: (key) => {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', {
            key,
            bubbles: true,
            cancelable: true,
          }),
        );
      },
      layers: [
        { open: () => inner.isOpen, returnFocus: () => innerTrigger },
        {
          open: () => editor.element.isConnected,
          returnFocus: () => editorTrigger,
        },
        { open: () => owner.isOpen, returnFocus: () => trigger },
      ],
    });
  } finally {
    inner.destroy();
    editor.close();
    owner.destroy();
  }
});

it('retains the editor draft when an outside pointerdown was already claimed', () => {
  const anchor = document.body.appendChild(document.createElement('button'));
  const outside = document.body.appendChild(document.createElement('button'));
  const onBeforeDismiss = vi.fn();
  const prevent = (event: Event) => event.preventDefault();
  document.addEventListener('pointerdown', prevent, {
    capture: true,
    once: true,
  });
  try {
    act(() => {
      close = mountEditorPopup(anchor, () => <input />, {
        label: 'Draft',
        onBeforeDismiss,
      }).close;
    });
    const input = document.querySelector('input')!;
    input.value = 'Unsaved';
    act(() => {
      outside.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
      );
    });
    expect(onBeforeDismiss).not.toHaveBeenCalled();
    expect(input.isConnected).toBe(true);
    expect(input.value).toBe('Unsaved');
  } finally {
    document.removeEventListener('pointerdown', prevent, true);
  }
});

it('commits multi-lookup once when leaving both editor and open option list', async () => {
  const anchor = document.body.appendChild(document.createElement('button'));
  const outside = document.body.appendChild(document.createElement('button'));
  const items = [
    { value: 1, label: 'One' },
    { value: 2, label: 'Two' },
  ];
  const apply = vi.fn();
  await act(async () => {
    close = mountEditorPopup(
      anchor,
      (cancel) => (
        <LookupField
          initial={[1]}
          context={null}
          options={{
            multiple: true,
            dataSource: {
              search: async () => ({ items }),
              resolve: async ({ ids }) =>
                items.filter((item) => ids.includes(item.value)),
            },
          }}
          apply={apply}
          cancel={cancel}
        />
      ),
      { label: 'Lookup' },
    ).close;
  });
  const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
  await act(async () => trigger.click());
  const option = await vi.waitFor(() => {
    const found = [
      ...document.querySelectorAll<HTMLElement>('[role="option"]'),
    ].find((node) => node.textContent?.includes('Two'));
    expect(found).toBeTruthy();
    return found!;
  });
  await act(async () => {
    option.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
    );
    option.click();
  });
  expect(apply).not.toHaveBeenCalled();
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  await act(async () => {
    outside.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
    );
  });
  expect(apply).toHaveBeenCalledExactlyOnceWith([1, 2]);
  expect(document.querySelector('.rv-editor-popup')).toBeNull();
});

it('does not pass outside presses through independent or validating layers', () => {
  const panel = document.body.appendChild(document.createElement('div'));
  const childTrigger = panel.appendChild(document.createElement('button'));
  const childSurface = document.body.appendChild(document.createElement('div'));
  const outsideTrigger = document.body.appendChild(
    document.createElement('button'),
  );
  const unrelatedSurface = document.body.appendChild(
    document.createElement('div'),
  );
  const owner = registerDismissalLayer(panel);
  const child = registerDismissalLayer(childSurface, childTrigger, true);
  try {
    expect(owner.isTop()).toBe(false);
    expect(owner.allowsOutsidePress()).toBe(true);
    const unrelated = registerDismissalLayer(
      unrelatedSurface,
      outsideTrigger,
      true,
    );
    expect(owner.allowsOutsidePress()).toBe(false);
    unrelated.release();
    const blocking = registerDismissalLayer(unrelatedSurface, childTrigger);
    expect(owner.allowsOutsidePress()).toBe(false);
    blocking.release();
    expect(owner.allowsOutsidePress()).toBe(true);
  } finally {
    child.release();
    owner.release();
  }
});
