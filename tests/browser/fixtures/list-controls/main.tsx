import { render } from 'preact';
import { useState } from 'preact/hooks';
import {
  Combobox,
  CommandPalette,
  Dropdown,
  Listbox,
  ListboxOption,
  MultiSelect,
  Tree,
} from '@revolist/ui/preact';
import { SharedResourcePicker } from '@revolist/ui/resource-picker/index';
import '@revolist/ui/styles.scss';

const scheme = new URLSearchParams(location.search).get('theme') ?? 'light';
document.documentElement.dataset.rvColorScheme = scheme;
// Controls inherit their text color, so the page sets it like any host.
Object.assign(document.body.style, {
  background: 'var(--rv-ui-surface)',
  color: 'var(--rv-ui-text)',
});

const names = [
  ...['Alpha', 'Beta', 'Gamma', 'Delta', 'Golf', 'Grape', 'Hotel', 'India'],
  ...['Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa'],
];
const options = names.map((label) => ({
  value: label,
  label,
  disabled: label === 'Gamma',
}));
const people = names.map((name) => ({ id: name, name, role: 'Crew' }));
const failing = {
  search: async () => {
    window.searches = (window.searches ?? 0) + 1;
    throw new Error('offline');
  },
  resolve: async () => [],
};

declare global {
  interface Window {
    searches?: number;
  }
}

function Choices() {
  const [value, setValue] = useState<string>();
  return (
    <Listbox label="Listbox" onSelect={setValue}>
      {options.map((option) => (
        <ListboxOption
          key={option.value}
          value={option.value}
          selected={option.value === value}
          disabled={option.disabled}
          onClick={() => setValue(option.value)}
          label={option.label}
        />
      ))}
    </Listbox>
  );
}

function App() {
  const [one, setOne] = useState<unknown>('Beta');
  const [many, setMany] = useState<unknown>(['Alpha', 'Beta']);
  const [crew, setCrew] = useState<readonly string[]>(['Beta']);
  const shared = { source: options, value: one, onChange: setOne };
  return (
    <main style={{ width: 320, display: 'grid', gap: 12, padding: 12 }}>
      <button>Start</button>
      <Dropdown {...shared} config={{ ariaLabel: 'Dropdown' }} />
      <button>After Dropdown</button>
      <Combobox {...shared} config={{ ariaLabel: 'Combobox' }} />
      <button>After Combobox</button>
      <MultiSelect
        source={options}
        value={many}
        onChange={setMany}
        config={{ ariaLabel: 'MultiSelect' }}
      />
      <button>After MultiSelect</button>
      <Combobox
        {...shared}
        config={{ ariaLabel: 'Autocomplete', autocomplete: true }}
      />
      <button>After Autocomplete</button>
      <SharedResourcePicker
        resources={people}
        selectedResourceIds={crew}
        onChange={setCrew}
        presentation="dropdown"
        preserveOrder
        isResourceDisabled={(person) => person.id === 'Gamma'}
        text={{
          groupAriaLabel: 'Crew picker',
          searchPlaceholder: 'Find crew',
          searchAriaLabel: 'Find crew',
          emptyResources: 'No crew',
          emptySearch: 'No matches',
        }}
      />
      <button>After Crew picker</button>
      <Dropdown
        source={[]}
        dataSource={failing}
        config={{ ariaLabel: 'Remote' }}
      />
      <button>After Remote</button>
      <Choices />
      <Tree
        label="Folders"
        nodes={[
          {
            id: 'docs',
            label: 'Docs',
            children: [
              { id: 'notes', label: 'Notes' },
              { id: 'plans', label: 'Plans' },
            ],
          },
          { id: 'media', label: 'Media' },
        ]}
      />
      <CommandPalette
        inline
        label="Commands"
        searchLabel="Search commands"
        emptyLabel="None"
        commands={names.map((label) => ({ id: label, label }))}
        onExecute={() => {}}
      />
    </main>
  );
}

render(<App />, document.getElementById('app')!);
