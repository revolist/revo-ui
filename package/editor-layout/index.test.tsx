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
  const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
  list.focus();
  list.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
  );
  // Focus stays on the list, which names the active option.
  expect(document.activeElement).toBe(list);
  expect(
    document
      .getElementById(list.getAttribute('aria-activedescendant')!)
      ?.getAttribute('data-editor-value'),
  ).toBe('avatar');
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

it('is one Tab stop that names an enabled option, with or without a selection', () => {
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
  const list = () => document.querySelector<HTMLElement>('[role="listbox"]')!;
  const active = () =>
    document
      .getElementById(list().getAttribute('aria-activedescendant')!)
      ?.getAttribute('data-editor-value');
  const optionStops = () =>
    [...document.querySelectorAll<HTMLElement>('[role="option"]')].filter(
      (option) => option.tabIndex >= 0,
    );
  draw();
  expect(list().tabIndex).toBe(0);
  expect(optionStops()).toEqual([]);
  expect(active()).toBe('first');
  draw('second');
  expect(active()).toBe('second');
  draw('locked');
  expect(active()).toBe('first');
  render(null, document.body);
});

it('draws options given as data with the same rows', () => {
  const select = vi.fn();
  const draw = (value?: string) =>
    render(
      <EditorList
        label="Formats"
        value={value}
        onSelect={select}
        options={[
          { value: 'locked', label: 'Locked', disabled: true },
          { value: 'number', label: 'Number', description: '1,000.12' },
          { value: 'text', label: 'Text' },
        ]}
      />,
      document.body,
    );
  draw();
  const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
  const options = [...list.querySelectorAll<HTMLElement>('[role="option"]')];
  expect(list.tabIndex).toBe(0);
  expect(options.map((option) => option.className)).toEqual([
    'rv-editor-list__item',
    'rv-editor-list__item',
    'rv-editor-list__item',
  ]);
  expect(
    options.map((option) => [
      option.getAttribute('aria-posinset'),
      option.getAttribute('aria-setsize'),
    ]),
  ).toEqual([
    ['1', '3'],
    ['2', '3'],
    ['3', '3'],
  ]);
  expect(list.getAttribute('aria-activedescendant')).toBe(options[1].id);
  expect(
    options[1].querySelector('.rv-editor-list__description')?.textContent,
  ).toBe('1,000.12');
  expect(options[2].textContent).toBe('Text');
  list.focus();
  list.dispatchEvent(new KeyboardEvent('keydown', { key: 't', bubbles: true }));
  expect(select).toHaveBeenLastCalledWith('text');
  draw('text');
  expect(options[2].getAttribute('aria-selected')).toBe('true');
  expect(options[2].classList.contains('rv-editor-list__item--selected')).toBe(
    true,
  );
  render(null, document.body);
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
