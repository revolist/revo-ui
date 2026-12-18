import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { Tree } from './index';
const host = document.createElement('div');
document.body.append(host);
afterEach(() => act(() => render(null, host)));
// The tree keeps focus and names its active row.
const activeRow = () =>
  document.getElementById(
    document.activeElement?.getAttribute('aria-activedescendant') ?? '',
  );

it('expands, navigates and selects nested nodes with the keyboard', () => {
  const change = vi.fn();
  act(() =>
    render(
      <Tree
        label="Folders"
        nodes={[
          { id: 'a', label: 'Folder', children: [{ id: 'b', label: 'File' }] },
          { id: 'c', label: 'Disabled', disabled: true },
        ]}
        onValueChange={change}
      />,
      host,
    ),
  );
  const folder = host.querySelector<HTMLElement>('[role=treeitem]')!;
  const tree = host.querySelector<HTMLElement>('[role=tree]')!;
  expect(folder.getAttribute('aria-expanded')).toBe('false');
  act(() => {
    tree.focus();
    tree.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
  });
  expect(folder.getAttribute('aria-expanded')).toBe('true');
  act(() =>
    tree.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    ),
  );
  expect(activeRow()?.textContent).toContain('File');
  act(() =>
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    ),
  );
  expect(change).toHaveBeenCalledWith('b');
  expect(activeRow()?.getAttribute('aria-selected')).toBe('true');
  act(() =>
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    ),
  );
  expect(activeRow()?.textContent).toContain('Folder');
});

it('selects with Space right after typing a name', () => {
  const change = vi.fn();
  act(() =>
    render(
      <Tree
        label="Folders"
        nodes={[
          { id: 'a', label: 'Alpha' },
          { id: 'b', label: 'Beta' },
        ]}
        onValueChange={change}
      />,
      host,
    ),
  );
  const press = (key: string) =>
    act(() =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      ),
    );
  act(() => host.querySelector<HTMLElement>('[role=tree]')!.focus());
  press('b');
  expect(activeRow()?.textContent).toContain('Beta');
  press(' ');
  expect(change).toHaveBeenCalledWith('b');
});
