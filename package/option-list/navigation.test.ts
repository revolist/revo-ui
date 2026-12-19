// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import {
  closesOptionList,
  isTextFieldKey,
  optionIndexForKey,
  revealOption,
} from './navigation';
import { opensOptionList } from './opening-keys';
import { createTypeahead } from './typeahead';

const options = [
  { label: 'Locked', disabled: true },
  { label: 'Golf' },
  { label: 'Grape' },
  { label: 'Green', disabled: true },
  { label: 'Green tea' },
  { label: 'Grill', disabled: true },
];
const labelOf = (option: { label: string }) => option.label;
const key = (name: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key: name, ...init });

it('reveals an option in its enclosing scroller without scrolling the page', () => {
  const box = document.createElement('div');
  const list = document.createElement('ul');
  const option = document.createElement('li');
  box.style.overflowY = 'auto';
  option.id = 'reveal-test-option';
  list.append(option);
  box.append(list);
  document.body.append(box);
  Object.defineProperty(box, 'clientHeight', { value: 100 });
  vi.spyOn(box, 'getBoundingClientRect').mockReturnValue({
    top: 50,
  } as DOMRect);
  vi.spyOn(option, 'getBoundingClientRect').mockReturnValue({
    top: 180,
    bottom: 200,
  } as DOMRect);
  revealOption(list, option.id);
  expect(box.scrollTop).toBe(50);
  box.remove();
});

it.each([
  ['Home', 4, 1],
  ['End', 1, 4],
  ['ArrowDown', 2, 4],
  ['ArrowDown', -1, 1],
  ['ArrowUp', -1, 4],
  ['ArrowUp', 4, 2],
])('%s from %i reaches %i, skipping disabled options', (name, from, to) => {
  expect(optionIndexForKey(name, options, from)).toBe(to);
});

it('wraps only when the host wants it', () => {
  expect(optionIndexForKey('ArrowDown', options, 4)).toBe(1);
  expect(optionIndexForKey('ArrowUp', options, 1)).toBe(4);
  expect(optionIndexForKey('ArrowDown', options, 4, false)).toBe(4);
  expect(optionIndexForKey('ArrowUp', options, 1, false)).toBe(1);
});

it('moves by ten with the page keys and stops at the ends', () => {
  const long = Array.from({ length: 25 }, (_, index) => ({
    disabled: index === 24,
  }));
  expect(optionIndexForKey('PageDown', long, 3)).toBe(13);
  expect(optionIndexForKey('PageDown', long, 20)).toBe(23);
  expect(optionIndexForKey('PageUp', long, 13)).toBe(3);
  expect(optionIndexForKey('PageUp', long, 4)).toBe(0);
});

it('reports other keys and lists without an enabled option', () => {
  expect(optionIndexForKey('Enter', options, 1)).toBeUndefined();
  expect(optionIndexForKey('End', [{ disabled: true }], -1)).toBe(-1);
  expect(optionIndexForKey('ArrowDown', [], -1)).toBe(-1);
});

it('leaves typing and cursor keys to text fields', () => {
  const input = document.createElement('input');
  const results: boolean[] = [];
  input.addEventListener('keydown', (event) =>
    results.push(isTextFieldKey(event)),
  );
  for (const name of ['a', ' ', 'Home', 'End', 'ArrowDown', 'PageDown']) {
    input.dispatchEvent(key(name));
  }
  expect(results).toEqual([true, true, true, true, false, false]);
});

it('opens and closes with the keys of a native select', () => {
  expect(opensOptionList(key('ArrowUp'), true)).toBe('open');
  expect(opensOptionList(key('g'), false)).toBe('move');
  expect(opensOptionList(key('g'), true)).toBeUndefined();
  expect(opensOptionList(key('c', { metaKey: true }), false)).toBeUndefined();
  expect(closesOptionList(key('ArrowUp', { altKey: true }))).toBe(true);
  expect(closesOptionList(key('ArrowUp'))).toBe(false);
});

it('keeps an option that still matches while the text grows', () => {
  const typeahead = createTypeahead();
  const type = (name: string, from: number) =>
    typeahead(key(name), options, from, labelOf);
  expect(type('g', 1)).toBe(2);
  expect(type('r', 2)).toBe(2);
  expect(type('e', 2)).toBe(4);
  // A space continues the search instead of choosing the option.
  expect(type('e', 4)).toBe(4);
  expect(type('n', 4)).toBe(4);
  expect(type(' ', 4)).toBe(4);
  expect(type('x', 4)).toBe(4);
});

it('cycles on a repeated letter and starts over after a pause', () => {
  let time = 0;
  const typeahead = createTypeahead(() => time);
  const type = (name: string, from: number) =>
    typeahead(key(name), options, from, labelOf);
  expect(type(' ', 1)).toBeUndefined();
  expect(type('g', -1)).toBe(1);
  expect(type('g', 1)).toBe(2);
  expect(type('g', 2)).toBe(4);
  time += 1000;
  expect(type('g', 4)).toBe(1);
  expect(typeahead(key('g', { ctrlKey: true }), options, 1, labelOf)).toBe(
    undefined,
  );
});
