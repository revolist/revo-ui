/** @jsxImportSource preact */
import { createRef, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { DropdownPopup } from './popup';

it('dismisses on outside presses handled by the target and respects popup ownership', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const owned = host.appendChild(document.createElement('button'));
  owned.id = 'owned-dropdown-popup';
  const outside = host.appendChild(document.createElement('button'));
  const mount = host.appendChild(document.createElement('div'));
  const trigger = createRef<HTMLDivElement>();
  const close = vi.fn();
  const press = (target: EventTarget) =>
    target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  const onOutsidePress = vi.fn((event: Event) => event.stopPropagation());
  outside.addEventListener('pointerdown', onOutsidePress);

  try {
    act(() => {
      render(
        <div>
          <div ref={trigger}>Open dropdown</div>
          <DropdownPopup
            triggerRef={trigger}
            closeOnClickOutside
            onClose={close}
          >
            <button aria-controls={owned.id}>Open nested popup</button>
          </DropdownPopup>
        </div>,
        mount,
      );
    });
    press(trigger.current!);
    press(mount.querySelector('button')!);
    press(owned);
    expect(close).not.toHaveBeenCalled();

    press(outside);
    expect(close).toHaveBeenCalledOnce();
    expect(onOutsidePress).toHaveBeenCalledOnce();

    act(() => render(null, mount));
    press(outside);
    expect(close).toHaveBeenCalledOnce();
  } finally {
    act(() => render(null, mount));
    host.remove();
  }
});
