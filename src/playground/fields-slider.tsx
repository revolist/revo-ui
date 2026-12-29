import {
  CircularSlider,
  PreactRangeSlider,
  SingleValueSlider,
  SliderField,
} from '@revolist/ui/preact';
import { type Demo, choice, number, toggle } from './model';

export const sliderFields = {
  'circular-slider': {
    title: 'Camera heading',
    detail: 'Rotate the dial to set a direction',
    fields: [
      number('value', 'Heading', 120, 0, 359),
      toggle('markers', 'Show markers', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <CircularSlider
        label="Heading"
        value={p.value}
        markers={p.markers}
        disabled={p.disabled}
        onValueChange={(value) => set({ value })}
      />
    ),
  },
  'range-slider': {
    title: 'Budget range',
    detail: 'Set the minimum and maximum budget for matching projects',
    fields: [
      number('fromValue', 'Minimum', 20, 0, 100),
      number('toValue', 'Maximum', 80, 0, 100),
      toggle('showRangeDisplay', 'Show range values', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <PreactRangeSlider
        min={0}
        max={100}
        fromValue={Math.min(p.fromValue, p.toValue)}
        toValue={Math.max(p.fromValue, p.toValue)}
        fromAriaLabel="Minimum budget"
        toAriaLabel="Maximum budget"
        showRangeDisplay={p.showRangeDisplay}
        disabled={p.disabled}
        onRangeChange={set}
      />
    ),
  },
  'single-value-slider': {
    title: 'Alert threshold',
    detail: 'Set the percentage that triggers an alert',
    fields: [
      number('value', 'Threshold', 60, 0, 100),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <SingleValueSlider
        ariaLabel="Alert threshold"
        min={0}
        max={100}
        value={p.value}
        ariaValueText={`${p.value}%`}
        disabled={p.disabled}
        onChange={(value) => set({ value })}
      />
    ),
    workspace: (p) => <small aria-live="polite">Alert at {p.value}%</small>,
  },
  'slider-field': {
    title: 'Notification volume',
    detail: 'Adjust the volume and choose how its value is displayed',
    fields: [
      number('value', 'Volume', 60, 0, 100),
      choice('layout', 'Layout', ['inline', 'stacked'], 'inline'),
      choice('placement', 'Value placement', ['end', 'thumb', 'none'], 'end'),
    ],
    render: (p, set) => (
      <SliderField
        label="Volume"
        ariaLabel="Volume"
        min={0}
        max={100}
        value={p.value}
        layout={p.layout}
        valuePlacement={p.placement}
        formatValue={(value) => `${value}%`}
        onChange={(value) => set({ value })}
      />
    ),
  },
} satisfies Record<string, Demo>;
