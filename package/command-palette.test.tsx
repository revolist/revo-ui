import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { CommandPalette } from './command-palette';

const host = document.createElement('div');
document.body.append(host);
afterEach(() => act(() => render(null, host)));

const commands = [
  { id: 'open', label: 'Open', group: 'File' },
  { id: 'save', label: 'Save', group: 'File' },
  { id: 'theme', label: 'Theme', group: 'View' },
];

function press(key: string) {
  act(() => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keyup', { key, bubbles: true }),
    );
  });
}

it('rings the active command in a dialog once the keyboard moves it', async () => {
  act(() =>
    render(
      <CommandPalette
        open
        label="Commands"
        searchLabel="Search commands"
        emptyLabel="None"
        commands={commands}
        onExecute={vi.fn()}
      />,
      host,
    ),
  );
  // The dialog mounts its content after the palette has rendered.
  const search = await vi.waitFor(() => {
    const field = document.querySelector<HTMLInputElement>(
      '[role="combobox"][aria-label="Search commands"]',
    );
    expect(field).not.toBeNull();
    return field!;
  });
  act(() => search.focus());
  press('ArrowDown');
  const active = document.getElementById(
    search.getAttribute('aria-activedescendant')!,
  )!;
  expect(active.textContent).toContain('Save');
  expect(active.classList.contains('focus-visible')).toBe(true);
});

it('keeps commands of a group together in their order', () => {
  act(() =>
    render(
      <CommandPalette
        inline
        label="Commands"
        searchLabel="Search commands"
        emptyLabel="None"
        commands={[...commands, { id: 'close', label: 'Close', group: 'File' }]}
        onExecute={vi.fn()}
      />,
      host,
    ),
  );
  const groups = [...host.querySelectorAll('[role="group"]')].map((group) =>
    [...group.querySelectorAll('[role="option"]')].map(
      (option) => option.textContent,
    ),
  );
  expect(groups).toEqual([['Open', 'Save', 'Close'], ['Theme']]);
});
