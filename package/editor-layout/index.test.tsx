// @vitest-environment happy-dom
import { h, render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import {
  EditorPane,
  EditorList,
  EditorListItem,
  EditorListItemContent,
  EditorListGroup,
} from './index';
afterEach(() => render(null, document.body));
it('shares icon/description rows and navigates across groups while skipping disabled items', () => {
  const select = vi.fn();
  render(
    <EditorList label="Formats" onSelect={select}>
      <EditorListItem
        value="none"
        selected
        icon={<svg />}
        label="None"
        description="No format"
      />
      <EditorListGroup label="Identity">
        <EditorListItem value="disabled" selected={false} disabled>
          Unavailable
        </EditorListItem>
        <EditorListItem value="avatar" selected={false} label="Avatar" />
      </EditorListGroup>
    </EditorList>,
    document.body,
  );
  expect(
    document.querySelector('[role=option]')?.hasAttribute('description'),
  ).toBe(false);
  expect(
    document.querySelector('.rv-editor-list__description')?.textContent,
  ).toBe('No format');
  expect(
    document
      .querySelector('.rv-editor-list__icon')
      ?.getAttribute('aria-hidden'),
  ).toBe('true');
  expect(
    document.querySelector('[role="group"]')?.getAttribute('aria-label'),
  ).toBe('Identity');
  const first = document.querySelector<HTMLButtonElement>(
    '[data-editor-value="none"]',
  )!;
  first.focus();
  first.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
  );
  expect(document.activeElement?.getAttribute('data-editor-value')).toBe(
    'avatar',
  );
  expect(select).toHaveBeenCalledWith('avatar');
});

it('supports a padded borderless inset list while keeping the default list presentation', () => {
  render(
    <div>
      <EditorList
        label="Inset formats"
        variant="plain"
        spacing="comfortable"
        onSelect={() => {}}
      >
        <EditorListItem value="number" selected>
          <EditorListItemContent label="Number" description="1,000.12" />
        </EditorListItem>
      </EditorList>
      <EditorList label="Default formats" onSelect={() => {}}>
        <EditorListItem value="text" selected>
          Text
        </EditorListItem>
      </EditorList>
    </div>,
    document.body,
  );
  const inset = document.querySelector('[aria-label="Inset formats"]')!;
  expect(inset.classList.contains('rv-editor-list--plain')).toBe(true);
  expect(inset.classList.contains('rv-editor-list--comfortable')).toBe(true);
  expect(inset.querySelector('[aria-selected="true"]')?.textContent).toBe(
    'Number1,000.12',
  );
  const standard = document.querySelector('[aria-label="Default formats"]')!;
  expect(standard.classList.contains('rv-editor-list--plain')).toBe(false);
  expect(standard.classList.contains('rv-editor-list--comfortable')).toBe(
    false,
  );
});

it('makes pane scrolling explicit without changing the default clipped pane', () => {
  render(
    <div>
      <EditorPane scrollable className="inspector">
        Scrollable
      </EditorPane>
      <EditorPane>Clipped</EditorPane>
    </div>,
    document.body,
  );
  const panes = document.querySelectorAll('.rv-editor-pane');
  expect(panes[0].classList.contains('rv-editor-pane--scrollable')).toBe(true);
  expect(panes[1].classList.contains('rv-editor-pane--scrollable')).toBe(false);
});

it('exposes general selection-list aliases without a separate implementation', async () => {
  const { Listbox, ListboxOption, ListboxGroup, ListboxOptionContent } =
    await import('../selection-list');
  expect(Listbox).toBe(EditorList);
  expect(ListboxOption).toBe(EditorListItem);
  expect(ListboxGroup).toBe(EditorListGroup);
  expect(ListboxOptionContent).toBe(EditorListItemContent);
});

it('allows an explicit keyboard entry point when a list has no current selection', () => {
  const host = document.createElement('div');
  try {
    render(
      <EditorList label="Available choices" onSelect={() => {}}>
        <EditorListItem value="first" selected={false} tabIndex={0}>
          First
        </EditorListItem>
      </EditorList>,
      host,
    );
    expect(
      host.querySelector('[role="option"]')?.getAttribute('tabindex'),
    ).toBe('0');
    expect(
      host.querySelector('[role="option"]')?.getAttribute('aria-selected'),
    ).toBe('false');
  } finally {
    render(null, host);
  }
});

it('applies independent layout and list item presets', () => {
  const host = document.createElement('div');
  render(
    <EditorList
      label="Items"
      onSelect={() => {}}
      preset={{ className: 'shared-list' }}
    >
      <EditorListItem
        value="a"
        selected
        preset={{ className: 'shared-item' }}
        label="Alpha"
      />
    </EditorList>,
    host,
  );
  expect(
    host.querySelector('[role="listbox"]')?.classList.contains('shared-list'),
  ).toBe(true);
  expect(
    host.querySelector('[role="option"]')?.classList.contains('shared-item'),
  ).toBe(true);
  expect(
    host.querySelector('[role="option"]')?.getAttribute('data-state'),
  ).toBe('selected');
  render(null, host);
});

it('exposes composed list item content within the item preset scope', () => {
  render(
    <EditorListItem value="x" selected label="Item" description="Details" />,
    document.body,
  );
  const content = document.querySelector('.rv-editor-list__content')!;
  expect(content.getAttribute('data-preset-scope')).toBe('inherit');
  expect(content.querySelector('[data-part="label"]')?.textContent).toBe(
    'Item',
  );
});

it('keeps exactly one option reachable by Tab without an enabled selection', async () => {
  const draw = (selected?: string) =>
    render(
      <EditorList label="Formats" onSelect={() => {}}>
        {['locked', 'first', 'second'].map((value) => (
          <EditorListItem
            key={value}
            value={value}
            selected={value === selected}
            disabled={value === 'locked'}
          >
            {value}
          </EditorListItem>
        ))}
      </EditorList>,
      document.body,
    );
  const tabStops = () =>
    [
      ...document.querySelectorAll<HTMLButtonElement>(
        '[role="option"]:not(:disabled)',
      ),
    ]
      .filter((option) => option.tabIndex === 0)
      .map((option) => option.dataset.editorValue);
  draw();
  expect(tabStops()).toEqual(['first']);
  draw('second');
  await vi.waitFor(() => expect(tabStops()).toEqual(['second']));
  draw('locked');
  await vi.waitFor(() => expect(tabStops()).toEqual(['first']));
  draw('first');
  draw('second');
  await vi.waitFor(() => expect(tabStops()).toEqual(['second']));
  // Selecting the fallback stop and clearing it before the observer runs
  // resets that option to -1; the list must still keep a stop.
  draw();
  await vi.waitFor(() => expect(tabStops()).toEqual(['first']));
  draw('first');
  draw();
  await vi.waitFor(() => expect(tabStops()).toEqual(['first']));
});

it('finds options by their label and leaves unmatched typing alone', () => {
  const select = vi.fn();
  render(
    <EditorList label="Formats" onSelect={select}>
      <EditorListItem value="a" selected label="Text" icon={<i>N</i>} />
      <EditorListItem value="b" selected={false} label="Number" />
    </EditorList>,
    document.body,
  );
  const press = (key: string) =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true }),
    );
  document.querySelector<HTMLElement>('[data-editor-value="a"]')!.focus();
  press('x');
  expect(select).not.toHaveBeenCalled();
  press('Escape');
  render(null, document.body);
});
