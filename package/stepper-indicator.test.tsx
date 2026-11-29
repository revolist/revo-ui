import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it } from 'vitest';
import { Stepper } from './stepper';

it('exposes solid markers by default and accepts outlined markers without changing state', () => {
  const host = document.createElement('div');
  const steps = [
    { id: 'first', label: 'First' },
    { id: 'second', label: 'Second' },
  ];
  act(() => render(<Stepper label="Workflow" step={1} steps={steps} />, host));
  const root = host.querySelector('[data-part="root"]')!;
  expect(root.getAttribute('data-indicator-style')).toBe('solid');
  expect(
    host.querySelectorAll('[data-part="step"]')[0].getAttribute('data-state'),
  ).toBe('complete');
  act(() =>
    render(
      <Stepper
        label="Workflow"
        step={1}
        indicatorStyle="outlined"
        steps={steps}
      />,
      host,
    ),
  );
  expect(root.getAttribute('data-indicator-style')).toBe('outlined');
  expect(
    host.querySelectorAll('[data-part="step"]')[1].getAttribute('data-state'),
  ).toBe('current');
  act(() => render(null, host));
});

it('keeps completed pipeline stage numbers and custom icons without changing other chevrons', () => {
  const host = document.createElement('div');
  const steps = [
    { id: 'one', label: 'One' },
    { id: 'two', label: 'Two', icon: '★' },
    { id: 'three', label: 'Three' },
  ];
  act(() =>
    render(
      <Stepper
        label="Pipeline"
        appearance="chevrons"
        chevronStyle="pipeline"
        step={2}
        steps={steps}
      />,
      host,
    ),
  );
  const indicators = host.querySelectorAll('[data-part="indicator"]');
  expect(indicators[0].textContent).toBe('1');
  expect(indicators[1].textContent).toBe('★');
  act(() =>
    render(
      <Stepper
        label="Pipeline"
        appearance="chevrons"
        chevronStyle="filled"
        step={2}
        steps={steps}
      />,
      host,
    ),
  );
  expect(indicators[0].querySelector('svg')).not.toBeNull();
  expect(indicators[1].querySelector('svg')).not.toBeNull();
  act(() => render(null, host));
});

it('exposes dotted connectors without changing state or hiding connector markers', () => {
  const host = document.createElement('div');
  act(() =>
    render(
      <Stepper
        label="Route"
        connector="dotted"
        step={1}
        steps={[
          { id: 'one', label: 'One', connectorMarker: '→' },
          { id: 'two', label: 'Two' },
        ]}
      />,
      host,
    ),
  );
  expect(
    host.querySelector('[data-part="root"]')?.getAttribute('data-connector'),
  ).toBe('dotted');
  expect(
    host.querySelector('[data-part="list"]')?.getAttribute('data-connector'),
  ).toBe('dotted');
  expect(
    host.querySelector('[data-part="connector-marker"]')?.textContent,
  ).toBe('→');
  expect(
    host.querySelectorAll('[data-part="step"]')[0].getAttribute('data-state'),
  ).toBe('complete');
  act(() =>
    render(
      <Stepper
        label="Route"
        connector="dotted"
        steps={[
          { id: 'one', label: 'One', connectorMarker: 0 },
          { id: 'two', label: 'Two' },
        ]}
      />,
      host,
    ),
  );
  expect(
    host.querySelector('[data-part="connector-marker"]')?.textContent,
  ).toBe('0');
  act(() => render(null, host));
});
