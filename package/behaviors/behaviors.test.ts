import { afterEach, expect, it, vi } from 'vitest';
import {
  attachRovingFocus,
  createFocusRecovery,
  createTypeahead,
  nextSelection,
  startDragSession,
} from './index';
import { checkDirection } from '../testing';

afterEach(() => document.body.replaceChildren());

it('tracks one tab stop and mirrors the forward key in RTL', async () => {
  const toolbar = document.createElement('div');
  const first = document.createElement('button');
  const disabled = document.createElement('button');
  const last = document.createElement('button');
  disabled.disabled = true;
  toolbar.append(first, disabled, last);
  document.body.append(toolbar);
  const direction = {
    orientation: 'horizontal' as const,
    items: () => [first, disabled, last],
  };
  const nav = attachRovingFocus(toolbar, direction);
  try {
    expect([first.tabIndex, disabled.tabIndex, last.tabIndex]).toEqual([
      0, -1, -1,
    ]);
    await checkDirection({
      document,
      setup(dir) {
        toolbar.style.direction = dir;
        first.focus();
        return () => last;
      },
      press(key) {
        first.dispatchEvent(
          new KeyboardEvent('keydown', {
            key,
            bubbles: true,
            cancelable: true,
          }),
        );
      },
    });
    expect([first.tabIndex, disabled.tabIndex, last.tabIndex]).toEqual([
      -1, -1, 0,
    ]);
  } finally {
    nav.destroy();
  }
  expect(last.hasAttribute('tabindex')).toBe(false);
});

it('reveals logical focus on mount and yields to subsequent user focus', () => {
  const current = document.body.appendChild(document.createElement('button'));
  const other = document.body.appendChild(document.createElement('button'));
  const reveal = vi.fn();
  const focus = createFocusRecovery<string>(document, reveal);
  current.focus();
  focus.request('deferred');
  expect(reveal).toHaveBeenLastCalledWith('deferred');
  const target = document.body.appendChild(document.createElement('button'));
  const unbind = focus.bind('deferred', target);
  expect(document.activeElement).toBe(target);
  unbind();
  focus.request('another');
  other.focus();
  focus.bind('another', target);
  expect(document.activeElement).toBe(other);
  focus.destroy();
});

it('ignores a different pointer and releases a cancelled drag', () => {
  const handle = document.body.appendChild(document.createElement('div'));
  const onMove = vi.fn();
  const pointer = (type: string, pointerId: number) =>
    new PointerEvent(type, { pointerId, bubbles: true });
  const release = startDragSession(handle, pointer('pointerdown', 1), {
    onMove,
  });
  try {
    handle.dispatchEvent(pointer('pointermove', 2));
    handle.dispatchEvent(pointer('pointercancel', 2));
    handle.dispatchEvent(pointer('pointermove', 1));
    expect(onMove).toHaveBeenCalledTimes(1);
    handle.dispatchEvent(pointer('pointercancel', 1));
    handle.dispatchEvent(pointer('pointermove', 1));
    expect(onMove).toHaveBeenCalledTimes(1);
  } finally {
    release();
  }
});

it('shares disabled-option rules across selection and typeahead', () => {
  const disabled = { label: 'Closed', disabled: true };
  const open = { label: 'Open', disabled: false };
  const pending = { label: 'Pending', disabled: false };
  expect(nextSelection([open], disabled, { multiple: true })).toEqual([open]);
  expect(nextSelection([open], pending, { multiple: true })).toEqual([
    open,
    pending,
  ]);
  expect(nextSelection([open], open, { multiple: true })).toEqual([]);
  const search = createTypeahead();
  expect(
    search(
      new KeyboardEvent('keydown', { key: 'c' }),
      [disabled, open],
      -1,
      (option) => option.label,
    ),
  ).toBe(-1);
});
