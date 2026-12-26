import { afterEach, expect, it, vi } from 'vitest';
import { createFocusRecovery, restoreFocus } from './focus-recovery';

afterEach(() => {
  document.body.replaceChildren();
});

function button(root: HTMLElement | ShadowRoot = document.body) {
  return root.appendChild(document.createElement('button'));
}

it('keeps waiting when a deferred candidate is disabled', () => {
  const opener = button();
  opener.focus();
  const focus = createFocusRecovery(document, () => {});
  try {
    focus.request('next');
    const disabled = button();
    disabled.disabled = true;
    const unbindDisabled = focus.bind('next', disabled);
    expect(document.activeElement).toBe(opener);
    const enabled = button();
    focus.bind('next', enabled);
    expect(document.activeElement).toBe(enabled);
    unbindDisabled();
    expect(focus.request('next')).toBe(true);
  } finally {
    focus.destroy();
  }
});

it('does not call focus again on the active target', () => {
  const target = button();
  target.focus();
  const spy = vi.spyOn(target, 'focus');
  expect(restoreFocus([target])).toBe(true);
  expect(spy).not.toHaveBeenCalled();
});

it('supersedes stale requests and releases bindings on destruction', () => {
  const opener = button();
  opener.focus();
  const reveal = vi.fn();
  const focus = createFocusRecovery(document, reveal);
  focus.request('first');
  focus.request('second');
  focus.bind('first', button());
  expect(document.activeElement).toBe(opener);
  focus.destroy();
  focus.bind('second', button());
  focus.request('second');
  expect(document.activeElement).toBe(opener);
  expect(reveal.mock.calls).toEqual([['first'], ['second']]);
});

it('cancels a pending request when the pointer leaves browser focus in place', () => {
  const opener = button();
  opener.focus();
  const focus = createFocusRecovery(document, () => {});
  try {
    focus.request('deferred');
    document.body.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true }),
    );
    focus.bind('deferred', button());
    expect(document.activeElement).toBe(opener);
  } finally {
    focus.destroy();
  }
});

it('keeps a request that synchronously supersedes a failed reveal', () => {
  const focus = createFocusRecovery(document, (key: string) => {
    if (key === 'old') {
      focus.request('new');
      throw new Error('Old reveal failed');
    }
  });
  try {
    expect(() => focus.request('old')).toThrow('Old reveal failed');
    const target = button();
    focus.bind('new', target);
    expect(document.activeElement).toBe(target);
  } finally {
    focus.destroy();
  }
});

it('a recycled element can only satisfy its latest logical binding', () => {
  const opener = button();
  opener.focus();
  const focus = createFocusRecovery(document, () => {});
  try {
    const target = document.createElement('button');
    const old = focus.bind('old', target);
    focus.request('old');
    document.body.append(target);
    focus.bind('new', target);
    expect(document.activeElement).toBe(opener);
    expect(focus.refresh()).toBe(false);
    old();
    expect(focus.request('new')).toBe(true);
    expect(document.activeElement).toBe(target);
  } finally {
    focus.destroy();
  }
});

it('retries an already-mounted target when the host re-enables it', () => {
  const opener = button();
  const target = button();
  target.disabled = true;
  opener.focus();
  const focus = createFocusRecovery(document, () => {});
  try {
    focus.bind('target', target);
    expect(focus.request('target')).toBe(false);
    expect(document.activeElement).toBe(opener);
    target.disabled = false;
    expect(focus.refresh()).toBe(true);
    expect(document.activeElement).toBe(target);
  } finally {
    focus.destroy();
  }
});

it('an obsolete disposer cannot remove a new binding for the same key and element', () => {
  const target = button();
  const focus = createFocusRecovery(document, () => {});
  try {
    const old = focus.bind('target', target);
    focus.bind('target', target);
    old();
    expect(focus.request('target')).toBe(true);
    expect(document.activeElement).toBe(target);
  } finally {
    focus.destroy();
  }
});
