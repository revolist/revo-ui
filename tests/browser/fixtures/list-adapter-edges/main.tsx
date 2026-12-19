import { render } from 'preact';
import { useState } from 'preact/hooks';
import { Listbox, ListboxOption, Tree } from '@revolist/ui/preact';
import '@revolist/ui/styles.scss';

const options = Array.from({ length: 500 }, (_, index) => ({
  value: String(index),
  label: `Item ${index}`,
}));

function App() {
  const [updates, setUpdates] = useState(0);
  const onSelect = () => setUpdates((count) => count + 1);
  return (
    <main>
      <div style={{ height: 240, overflow: 'auto' }}>
        <Listbox
          label="Controlled listbox"
          options={options}
          value="0"
          onSelect={onSelect}
        />
      </div>
      <Listbox label="Child Listbox" onSelect={onSelect}>
        <ListboxOption value="one" selected={false} onClick={onSelect}>
          One
        </ListboxOption>
      </Listbox>
      <Tree
        onValueChange={onSelect}
        label="Tree with a disabled child"
        defaultExpanded={['root', 'disabled']}
        nodes={[
          {
            id: 'root',
            label: 'Root',
            children: [
              {
                id: 'disabled',
                label: 'Disabled branch',
                disabled: true,
                children: [{ id: 'nested', label: 'Nested child' }],
              },
              { id: 'enabled', label: 'Enabled child' },
            ],
          },
        ]}
      />
      <output data-testid="updates">{updates}</output>
    </main>
  );
}

render(<App />, document.getElementById('app')!);
