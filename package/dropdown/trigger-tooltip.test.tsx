// @vitest-environment happy-dom
/** @jsxImportSource preact */
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { Dropdown, type DropdownConfig } from './index';
import { Combobox, MultiSelect } from '../pickers';

const LONG = 'Customer lifetime value (projected, all regions)';
const source = [
  { value: 'long', label: LONG },
  { value: 'short', label: 'Name' },
];
const host = document.createElement('div');

afterEach(() => {
  act(() => render(null, host));
  host.remove();
  vi.useRealTimers();
});

const tooltip = () =>
  document.querySelector<HTMLElement>('[role="tooltip"]')?.textContent;

/** happy-dom has no layout, so the label reports the widths a cut one has. */
function clip(element: Element) {
  Object.defineProperties(element, {
    scrollWidth: { configurable: true, value: 320 },
    clientWidth: { configurable: true, value: 90 },
  });
}

function draw(value: string, config: DropdownConfig = {}, title?: string) {
  document.body.append(host);
  act(() =>
    render(
      <Dropdown
        source={source}
        value={value}
        config={config}
        triggerAttributes={title ? { title } : undefined}
      />,
      host,
    ),
  );
  return host.querySelector<HTMLElement>('[data-part="trigger"]')!;
}

it('shows a cut-off label on focus and hides it with Escape', () => {
  const trigger = draw('long', { overflowTooltip: true });
  clip(host.querySelector('.selected-value > span')!);
  act(() => trigger.focus());
  expect(tooltip()).toBe(LONG);
  const escape = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  act(() => {
    trigger.dispatchEvent(escape);
  });
  expect(tooltip()).toBeUndefined();
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
});

it('shows a cut-off label after the hover delay', () => {
  vi.useFakeTimers();
  const trigger = draw('long', { overflowTooltip: true });
  clip(host.querySelector('.selected-value > span')!);
  act(() => {
    trigger.dispatchEvent(new PointerEvent('pointerenter'));
  });
  act(() => {
    vi.runAllTimers();
  });
  expect(tooltip()).toBe(LONG);
});

it('shows nothing while the label fits', () => {
  const trigger = draw('short', { overflowTooltip: true });
  act(() => trigger.focus());
  expect(tooltip()).toBeUndefined();
});

it('shows nothing for a cut-off label when the option is off', () => {
  const trigger = draw('long');
  clip(host.querySelector('.selected-value > span')!);
  act(() => trigger.focus());
  expect(tooltip()).toBeUndefined();
});

it('keeps the host hint and adds the cut-off label above it', () => {
  const trigger = draw('long', { overflowTooltip: true }, 'Grouping field');
  clip(host.querySelector('.selected-value > span')!);
  act(() => trigger.focus());
  expect(tooltip()).toBe(`${LONG}\nGrouping field`);
});

it('hides the label when the list opens', () => {
  const trigger = draw('long', { overflowTooltip: true });
  clip(host.querySelector('.selected-value > span')!);
  act(() => trigger.focus());
  expect(tooltip()).toBe(LONG);
  act(() => {
    trigger.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
  });
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  expect(tooltip()).toBeUndefined();
});

it('shows cut-off tags of MultiSelect and the label of Combobox', () => {
  document.body.append(host);
  const config = { overflowTooltip: true };
  act(() =>
    render(
      <MultiSelect source={source} value={['long', 'short']} config={config} />,
      host,
    ),
  );
  let trigger = host.querySelector<HTMLElement>('[data-part="trigger"]')!;
  clip(host.querySelector('.selected-tag-label')!);
  act(() => trigger.focus());
  expect(tooltip()).toBe(LONG);
  act(() => trigger.blur());

  act(() => render(null, host));
  act(() =>
    render(<Combobox source={source} value="long" config={config} />, host),
  );
  trigger = host.querySelector<HTMLElement>('[data-part="trigger"]')!;
  clip(host.querySelector('.selected-value > span')!);
  act(() => trigger.focus());
  expect(tooltip()).toBe(LONG);
});

it('shows the cut-off value of an editable field', () => {
  draw('long', { overflowTooltip: true, autocomplete: true });
  const input = host.querySelector('input')!;
  clip(input);
  act(() => input.focus());
  expect(tooltip()).toBe(LONG);
});
