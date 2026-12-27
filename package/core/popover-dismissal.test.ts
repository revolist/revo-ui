import { afterEach, expect, it, vi } from 'vitest';
import { bindPopoverDismissal } from './popover-dismissal';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

it('clears a queued closed-shadow press classification when released', () => {
  vi.useFakeTimers();
  const host = document.body.appendChild(document.createElement('div'));
  const root = host.attachShadow({ mode: 'closed' });
  const anchor = root.appendChild(document.createElement('button'));
  const sibling = root.appendChild(document.createElement('button'));
  const content = document.body.appendChild(document.createElement('div'));
  const dismiss = vi.fn();
  const release = bindPopoverDismissal({ anchor, content }, dismiss);

  sibling.dispatchEvent(
    new Event('pointerdown', { bubbles: true, composed: true }),
  );
  expect(vi.getTimerCount()).toBe(1);

  release();
  expect(vi.getTimerCount()).toBe(0);
  expect(dismiss).not.toHaveBeenCalled();
});

it('honors an outside press already claimed by the application', () => {
  const anchor = document.body.appendChild(document.createElement('button'));
  const outside = document.body.appendChild(document.createElement('button'));
  const content = document.body.appendChild(document.createElement('div'));
  document.addEventListener('pointerdown', (event) => event.preventDefault(), {
    capture: true,
    once: true,
  });
  const dismiss = vi.fn();
  const release = bindPopoverDismissal({ anchor, content }, dismiss);

  try {
    const pointerDown = { bubbles: true, cancelable: true };
    outside.dispatchEvent(new Event('pointerdown', pointerDown));
    expect(dismiss).not.toHaveBeenCalled();

    outside.dispatchEvent(new Event('pointerdown', pointerDown));
    expect(dismiss).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ reason: 'outside-press', source: 'pointer' }),
    );
  } finally {
    release();
  }
});
