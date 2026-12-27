import { afterEach, expect, it } from 'vitest';
import { checkPattern } from './pattern';

afterEach(() => {
  document.body.replaceChildren();
});

function combobox() {
  document.body.innerHTML = `
    <label for="control">Customer</label>
    <input id="control" role="combobox" aria-expanded="true"
      aria-controls="options" aria-activedescendant="active">
    <div id="options" role="listbox">
      <div id="active" role="option">Current customer</div>
    </div>
    <div id="unrelated">Another control</div>
  `;
  return document.querySelector<HTMLElement>('#control')!;
}

it('accepts a labelled native range without an explicit role', () => {
  document.body.innerHTML =
    '<label>Volume <input type="range" min="0" max="100" value="50"></label>';
  expect(checkPattern(document.querySelector('input')!, 'slider')).toEqual([]);
});

it('rejects an open combobox whose control points to another part of the page', () => {
  const field = combobox();
  expect(checkPattern(field, 'combobox')).toEqual([]);
  field.setAttribute('aria-controls', 'unrelated');
  expect(checkPattern(field, 'combobox')).toContain(
    'Expected aria-controls to resolve to the open popup with role "listbox".',
  );
});

it('rejects an active descendant outside the owned popup', () => {
  const field = combobox();
  field.setAttribute('aria-activedescendant', 'unrelated');
  expect(checkPattern(field, 'combobox')).toContain(
    'Expected aria-activedescendant to name an owned element.',
  );
});

it('accepts a portalled dialog explicitly declared by a combobox', () => {
  const field = combobox();
  const dialog = document.createElement('dialog');
  dialog.id = 'calendar';
  document.body.append(dialog);
  field.setAttribute('aria-haspopup', 'dialog');
  field.setAttribute('aria-controls', 'calendar');
  field.removeAttribute('aria-activedescendant');
  expect(checkPattern(field, 'combobox')).toEqual([]);
});

it('reports unresolved entries even if another aria-controls reference is valid', () => {
  const field = combobox();
  field.setAttribute('aria-controls', 'options missing');
  expect(checkPattern(field, 'combobox')).toContain(
    'Expected aria-controls to resolve to the open popup with role "listbox".',
  );
});
