import { render } from 'preact';
import { useState } from 'preact/hooks';
import { Dropdown, Listbox, Tree } from '@revolist/ui/preact';
import '@revolist/ui/styles.scss';

const scheme = new URLSearchParams(location.search).get('theme') ?? 'light';
document.documentElement.dataset.rvColorScheme = scheme;
Object.assign(document.body.style, {
  background: 'var(--rv-ui-surface)',
  color: 'var(--rv-ui-text)',
});

const label = (index: number) =>
  index === 3210 ? 'Zebra' : `Item ${String(index).padStart(4, '0')}`;
const items = Array.from({ length: 5000 }, (_, index) => ({
  value: String(index),
  label: label(index),
}));
const folders = Array.from({ length: 400 }, (_, index) => ({
  id: `folder-${index}`,
  label: `Folder ${index}`,
  children: [
    { id: `first-${index}`, label: `First ${index}` },
    { id: `second-${index}`, label: `Second ${index}` },
  ],
}));

function App() {
  const [chosen, setChosen] = useState<unknown>('2');
  const [value, setValue] = useState<string>();
  return (
    <main style={{ width: 320, display: 'grid', gap: 12, padding: 12 }}>
      <Dropdown
        source={items}
        value={chosen}
        onChange={setChosen}
        config={{ ariaLabel: 'Long dropdown' }}
      />
      <div style={{ height: 240, overflow: 'auto' }}>
        <Listbox
          label="Long listbox"
          options={items}
          value={value}
          onSelect={setValue}
        />
      </div>
      <div style={{ height: 240, overflow: 'auto' }}>
        <Tree
          label="Long tree"
          nodes={folders}
          defaultExpanded={folders.map((folder) => folder.id)}
        />
      </div>
    </main>
  );
}

/**
 * Lists that scroll with the page, sit below the fold, mix row heights or
 * grow past the windowing threshold, picked by `?case=`.
 */
function PageList() {
  const [value, setValue] = useState<string>();
  return (
    <main style={{ width: 320, padding: 12 }}>
      <div style={{ height: 1500 }}>Above the list</div>
      <Listbox
        label="Page listbox"
        options={items}
        value={value}
        onSelect={setValue}
      />
    </main>
  );
}

function MixedList() {
  const nodes = items.slice(0, 400).map((item, index) => ({
    id: item.value,
    // Labels that wrap make rows of different heights.
    label:
      index % 3 === 0
        ? `${item.label} with a long label that wraps onto more lines`
        : item.label,
  }));
  return (
    <div style={{ width: 160, height: 240, overflow: 'auto' }}>
      <Tree label="Mixed tree" nodes={nodes} />
    </div>
  );
}

function GrowingList() {
  const [count, setCount] = useState(90);
  const [value, setValue] = useState<string>();
  return (
    <main style={{ width: 320, padding: 12 }}>
      <button onClick={() => setCount((current) => current + 30)}>
        Add rows
      </button>
      <div style={{ height: 240, overflow: 'auto' }}>
        <Listbox
          label="Growing listbox"
          options={items.slice(0, count)}
          value={value}
          onSelect={setValue}
        />
      </div>
    </main>
  );
}

function UnwindowedDropdown() {
  const [chosen, setChosen] = useState<unknown>('2');
  return (
    <Dropdown
      source={items}
      value={chosen}
      onChange={setChosen}
      config={{ ariaLabel: 'Full dropdown', virtualScroll: false }}
    />
  );
}

function AutocompleteDropdown() {
  const virtualScroll =
    new URLSearchParams(location.search).get('window') === 'off'
      ? false
      : { minRows: 2, overscan: 0 };
  return (
    <Dropdown
      source={items}
      config={{ autocomplete: true, ariaLabel: 'Long combobox', maxHeight: 120, virtualScroll }}
    />
  );
}

const cases: Record<string, () => preact.JSX.Element> = {
  off: UnwindowedDropdown,
  autocomplete: AutocompleteDropdown,
  page: PageList,
  mixed: MixedList,
  grow: GrowingList,
};
const kind = new URLSearchParams(location.search).get('case') ?? '';
if (kind === 'html') {
  document.documentElement.style.overflowY = 'scroll';
}
if (kind === 'body') {
  // An app shell: the page does not scroll, body does.
  document.documentElement.style.overflow = 'hidden';
  Object.assign(document.body.style, {
    height: '100vh',
    overflow: 'auto',
    margin: '0',
  });
}
const Root =
  cases[kind] ?? (kind === 'html' || kind === 'body' ? PageList : App);

render(<Root />, document.getElementById('app')!);
