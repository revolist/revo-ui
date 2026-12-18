import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { expect, it, vi } from 'vitest';
import { ButtonControl, Input } from './react-control';

it('shares standard presentation and forwards native React refs, values and handlers', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onClick = vi.fn();
  const ref = vi.fn();
  flushSync(() =>
    root.render(
      createElement(
        'div',
        null,
        createElement(Input, {
          type: 'checkbox',
          checked: true,
          readOnly: true,
          className: 'local',
          ref,
        }),
        createElement(ButtonControl, { onClick }, 'Save'),
      ),
    ),
  );
  const input = host.querySelector('input')!;
  expect(ref).toHaveBeenCalledWith(input);
  expect(input.className).toBe('rv-checkbox local');
  expect(input.checked).toBe(true);
  const button = host.querySelector('button')!;
  expect(button.type).toBe('button');
  expect(button.className).toBe('rv-btn');
  button.click();
  expect(onClick).toHaveBeenCalledOnce();
  flushSync(() => root.unmount());
  expect(ref.mock.calls.at(-1)?.[0]).toBeNull();
  host.remove();
});
