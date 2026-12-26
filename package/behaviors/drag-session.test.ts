import { afterEach, expect, it, vi } from 'vitest';
import { startDragSession } from './drag-session';

afterEach(() => {
  document.body.replaceChildren();
});

it('cancels the focused drag after an unclaimed Escape', () => {
  const handle = document.body.appendChild(document.createElement('button'));
  const moves = vi.fn();
  const pointer = (kind: string) =>
    new PointerEvent(kind, { pointerId: 1, bubbles: true });
  const escape = () =>
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
  const release = startDragSession(handle, pointer('pointerdown'), {
    onMove: moves,
  });
  try {
    handle.focus();
    const claimed = escape();
    claimed.preventDefault();
    handle.dispatchEvent(claimed);
    handle.dispatchEvent(pointer('pointermove'));
    expect(moves).toHaveBeenCalledTimes(1);

    const cancel = escape();
    handle.dispatchEvent(cancel);
    handle.dispatchEvent(pointer('pointermove'));
    expect(cancel.defaultPrevented).toBe(true);
    expect(moves).toHaveBeenCalledTimes(1);

    const after = escape();
    handle.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  } finally {
    release();
  }
});
