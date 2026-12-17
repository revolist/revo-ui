// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { Dropdown } from './index';
import type { DropdownConfig } from './dropdown.types';

const source = ['Delta', 'Alpha', 'Charlie', 'Bravo'].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
let host: HTMLElement;

beforeEach(() => {
  host = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  act(() => render(null, host));
  host.remove();
});

const draw = (value: string | string[] | undefined, config: DropdownConfig) =>
  act(() =>
    render(<Dropdown source={source} value={value} config={config} />, host),
  );
const toggle = () =>
  act(() => host.querySelector<HTMLElement>('.dropdown-trigger')!.click());
const labels = () =>
  [...document.querySelectorAll('[role="option"]')].map((option) =>
    option.textContent?.trim(),
  );

it('keeps the source order by default', () => {
  draw('charlie', {});
  toggle();
  expect(labels()).toEqual(['Delta', 'Alpha', 'Charlie', 'Bravo']);
});

it('lists the selected option first and focuses it', () => {
  draw('charlie', { selectedFirst: true });
  toggle();
  expect(labels()).toEqual(['Charlie', 'Delta', 'Alpha', 'Bravo']);
  expect(
    document.querySelector('.dropdown-option.focused')?.textContent,
  ).toContain('Charlie');
});

it('keeps the order without a selection', () => {
  draw(undefined, { selectedFirst: true });
  toggle();
  expect(labels()).toEqual(['Delta', 'Alpha', 'Charlie', 'Bravo']);
});

it('applies after sorting', () => {
  draw('charlie', { selectedFirst: true, sortDirection: 'asc' });
  toggle();
  expect(labels()).toEqual(['Charlie', 'Alpha', 'Bravo', 'Delta']);
});

it('does not move multi-select options until the popup is reopened', () => {
  const config = { selectedFirst: true, multiSelect: true };
  draw(['charlie'], config);
  toggle();
  expect(labels()).toEqual(['Charlie', 'Delta', 'Alpha', 'Bravo']);
  draw(['charlie', 'bravo'], config);
  expect(labels()).toEqual(['Charlie', 'Delta', 'Alpha', 'Bravo']);
  toggle();
  toggle();
  expect(labels()).toEqual(['Charlie', 'Bravo', 'Delta', 'Alpha']);
});

it('uses the latest value each time an editable field opens', () => {
  const config = { selectedFirst: true, autocomplete: true };
  draw('charlie', config);
  draw('bravo', config);
  act(() => host.querySelector<HTMLElement>('input')!.click());
  expect(labels()[0]).toBe('Bravo');
});

it('focuses a selected option after reopening an editable multi-select', () => {
  const config = { selectedFirst: true, autocomplete: true, multiSelect: true };
  const input = () => host.querySelector<HTMLInputElement>('input')!;
  const press = (key: string) =>
    act(() => {
      input().dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      );
    });
  draw(['charlie'], config);
  act(() => input().click());
  press('ArrowUp');
  expect(
    document.querySelector('.dropdown-option.focused')?.textContent,
  ).toContain('Bravo');
  draw(['charlie', 'bravo'], config);
  press('Escape');
  expect(labels()).toEqual([]);

  act(() => input().click());
  expect(labels()).toEqual(['Charlie', 'Bravo', 'Delta', 'Alpha']);
  expect(
    document.querySelector('.dropdown-option.focused')?.textContent,
  ).toContain('Charlie');
});
