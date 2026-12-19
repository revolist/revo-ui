import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Dropdown, MultiSelect } from '@revolist/ui/preact';
import type { DropdownEnvironment } from '@revolist/ui/dropdown/index';
import { Example } from './catalog';

const products = Array.from({ length: 5_000 }, (_, index) => {
  const number = String(index + 1).padStart(4, '0');
  return { value: number, label: `Product ${number}` };
});

function useRenderedOptions() {
  const [rendered, setRendered] = useState<number>();
  const onOpen: DropdownEnvironment['onOpen'] = (trigger) => {
    const id = trigger.getAttribute('aria-controls');
    const list = id ? trigger.ownerDocument.getElementById(id) : null;
    if (!list) {
      return;
    }
    const measure = () =>
      setRendered(list.querySelectorAll('[role=option]').length);
    const observer = new MutationObserver(measure);
    observer.observe(list, { childList: true });
    measure();
    return () => {
      observer.disconnect();
      setRendered(undefined);
    };
  };
  return { rendered, environment: { onOpen } };
}

function RenderedOptions({ count }: { count: number | undefined }) {
  return (
    <output aria-label="Rendered options" aria-live="off">
      {count === undefined
        ? 'Open the list to see how many options are rendered.'
        : `${count.toLocaleString('en-US')} of 5,000 options rendered`}
    </output>
  );
}

export function VirtualDropdownExample() {
  const [product, setProduct] = useState<string>();
  const { rendered, environment } = useRenderedOptions();
  return (
    <Example title="Virtualized dropdown">
      <p>
        Scroll through 5,000 products. Only options near the visible area are
        rendered, even though you can scroll through the entire catalog.
      </p>
      <RenderedOptions count={rendered} />
      <Dropdown
        className="rv-select"
        source={products}
        value={product}
        onChange={(value) =>
          setProduct(Array.isArray(value) ? value[0] : value)
        }
        placeholder="Choose a product"
        config={{
          ariaLabel: 'Virtualized product dropdown',
          maxHeight: 220,
          virtualScroll: true,
        }}
        environment={environment}
      />
    </Example>
  );
}

export function VirtualMultiselectExample() {
  const [selection, setSelection] = useState<string[]>([]);
  const { rendered, environment } = useRenderedOptions();
  return (
    <Example title="Virtualized multiselect">
      <p>
        Select a product, scroll to the end and pick another. Your selections
        are kept even when their rows leave the rendered window.
      </p>
      <RenderedOptions count={rendered} />
      <MultiSelect
        source={products}
        value={selection}
        onChange={(value) =>
          setSelection(Array.isArray(value) ? value : [value])
        }
        placeholder="Choose products"
        config={{
          ariaLabel: 'Virtualized product multiselect',
          maxHeight: 220,
          selectedDisplay: 'count',
          virtualScroll: true,
        }}
        environment={environment}
      />
    </Example>
  );
}
