import { h } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { AppearanceConfigurator } from '@revolist/ui/appearance-configurator';
import { createBenchmarkCardContent } from '@revolist/ui/benchmark-card';
import {
  createMetricProgressRow,
  createRecordNavigation,
} from '@revolist/ui/native';
import {
  choice,
  number,
  text,
  toggle,
  type Demo,
  type Settings,
} from './model';

const defaults = {
  density: 'comfortable',
  columnLines: true,
  rowStripes: false,
  resizable: true,
  movable: true,
};
const labels = {
  appearance: 'Appearance',
  density: 'Density',
  columnLines: 'Column lines',
  rowStripes: 'Row stripes',
  columns: 'Columns',
  resizable: 'Resizable',
  movable: 'Movable',
  reset: 'Reset',
};
const densityOptions = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' },
];
const appearanceState = (p: Settings) => ({
  density: p.density,
  columnLines: p.columnLines,
  rowStripes: p.rowStripes,
  resizable: p.resizable,
  movable: p.movable,
});

function NativePreview({ create }: { create: (doc: Document) => HTMLElement }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const host = ref.current;
    if (!host) {
      return;
    }
    const doc = host.ownerDocument;
    const active = [...host.querySelectorAll('button')].findIndex(
      (button) => button === doc.activeElement,
    );
    host.replaceChildren(create(doc));
    if (active < 0) {
      return;
    }
    const buttons = [...host.querySelectorAll('button')];
    const same = buttons[active];
    const next =
      same && !same.disabled
        ? same
        : buttons.find((button) => !button.disabled);
    next?.focus();
  }, [create]);

  return <div ref={ref} />;
}

const format = (value: unknown) => JSON.stringify(value, null, 2);

const benchmarkContent = (p: Settings) => ({
  title: 'On-time delivery',
  description: 'Last quarter',
  value: `${p.value}%`,
  benchmark: `Average ${p.benchmark}%`,
  change: `${p.value - p.benchmark} percentage points`,
  changeTone: p.tone,
  progress: { value: p.value, label: 'On-time delivery' },
});

const metricOptions = (p: Settings) => ({
  label: 'Budget spent',
  meterLabel: 'Budget spent',
  value: p.spent,
  maximum: p.budget,
  formattedValue: new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(p.spent),
  detail: p.detail,
});

const records = [
  'North warehouse',
  'South warehouse',
  'East warehouse',
  'West warehouse',
];
const navigationLabels = (p: Settings) => ({
  count: records.length,
  previousLabel: 'Previous warehouse',
  nextLabel: 'Next warehouse',
  ...(p.showLabels && { previousText: 'Previous', nextText: 'Next' }),
});

export const direct: Record<string, Demo> = {
  'appearance-configurator': {
    title: 'Order table appearance',
    detail: 'Set density, grid lines, and column interactions.',
    fields: [
      choice(
        'density',
        'Density',
        densityOptions.map(({ value }) => value),
        defaults.density,
      ),
      toggle('columnLines', 'Column lines', defaults.columnLines),
      toggle('rowStripes', 'Row stripes', defaults.rowStripes),
      toggle('resizable', 'Resizable columns', defaults.resizable),
      toggle('movable', 'Movable columns', defaults.movable),
    ],
    render: (p, set) => (
      <AppearanceConfigurator
        labels={labels}
        densityOptions={densityOptions}
        state={appearanceState(p)}
        onChange={set}
        onReset={() => set(defaults)}
      />
    ),
    source: (p) => `import { useState } from 'preact/hooks';
import { AppearanceConfigurator } from '@revolist/ui/appearance-configurator';
import '@revolist/ui/styles.css';

const labels = ${format(labels)};
const densityOptions = ${format(densityOptions)};
const defaults = ${format(defaults)};

export function OrderTableAppearance() {
  const [state, setState] = useState(${format(appearanceState(p))});
  return (
    <AppearanceConfigurator
      labels={labels}
      densityOptions={densityOptions}
      state={state}
      onChange={(patch) => setState((current) => ({ ...current, ...patch }))}
      onReset={() => setState(defaults)}
    />
  );
}`,
  },
  'benchmark-card': {
    title: 'Delivery performance',
    detail: 'Compare the quarterly delivery rate with the team average.',
    fields: [
      number('value', 'Delivery rate (%)', 85),
      number('benchmark', 'Benchmark (%)', 75),
      choice('tone', 'Change tone', ['positive', 'neutral', 'negative']),
    ],
    render: (p) => (
      <NativePreview
        create={(doc) => createBenchmarkCardContent(doc, benchmarkContent(p))}
      />
    ),
    source: (
      p,
    ) => `import { createBenchmarkCardContent } from '@revolist/ui/benchmark-card';
import '@revolist/ui/styles.css';

const card = createBenchmarkCardContent(document, ${format(benchmarkContent(p))});
document.body.append(card);`,
  },
  'metric-progress-row': {
    title: 'Quarterly budget',
    detail: 'Show current spend against its budget.',
    fields: [
      number('spent', 'Spend', 7200, 0, 15000, 100),
      number('budget', 'Budget', 10000, 100, 15000, 100),
      text('detail', 'Detail', 'This quarter'),
    ],
    render: (p) => (
      <NativePreview
        create={(doc) => createMetricProgressRow(doc, metricOptions(p))}
      />
    ),
    source: (
      p,
    ) => `import { createMetricProgressRow } from '@revolist/ui/native';
import '@revolist/ui/styles.css';

const row = createMetricProgressRow(document, ${format(metricOptions(p))});
document.body.append(row);`,
  },
  'record-navigation': {
    title: 'Warehouse records',
    detail: 'Move through the warehouse detail views in order.',
    fields: [
      number('index', 'Record index', 0, 0, records.length - 1),
      toggle('showLabels', 'Text buttons', false),
    ],
    render: (p, set) => (
      <NativePreview
        create={(doc) =>
          createRecordNavigation(doc, {
            ...navigationLabels(p),
            index: p.index,
            label: `${p.index + 1} of ${records.length}`,
            onPrevious: () => set({ index: p.index - 1 }),
            onNext: () => set({ index: p.index + 1 }),
          })
        }
      />
    ),
    workspace: (p) => <strong>{records[p.index]}</strong>,
    source: (
      p,
    ) => `import { createRecordNavigation } from '@revolist/ui/native';
import '@revolist/ui/styles.css';

const options = ${format(navigationLabels(p))};
const host = document.createElement('div');
document.body.append(host);
let index = ${p.index};

function render() {
  host.replaceChildren(createRecordNavigation(document, {
    ...options,
    index,
    label: \`\${index + 1} of \${options.count}\`,
    onPrevious: () => { index--; render(); },
    onNext: () => { index++; render(); },
  }));
}

render();`,
  },
};
