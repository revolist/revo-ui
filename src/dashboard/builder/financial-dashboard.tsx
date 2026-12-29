import { h } from 'preact';
import { useState } from 'preact/hooks';
import {
  DashboardBuilder,
  type DashboardBuilderMode,
  type DashboardBuilderSource,
  type DashboardBuilderWidget,
} from '@revolist/ui/preact';
import {
  applyDashboardCommands,
  createDashboard,
  createDashboardRegistry,
  type DashboardDocument,
} from '../../../package/dashboard/model';
import { periods } from '../data';
import { FinancialDashboardToolbar } from './toolbar';
import {
  FinancialChart,
  FinancialMetric,
  FinancialPivot,
  measures,
} from './widgets';
import './financial-dashboard.css';

const dataSources: readonly DashboardBuilderSource[] = [
  {
    id: 'sales',
    title: 'Sales ledger',
    dimensions: [
      { value: 'month', label: 'Month' },
      { value: 'quarter', label: 'Quarter' },
    ],
    measures,
    filters: [
      {
        field: 'period',
        label: 'Reporting period',
        choices: periods.slice(1).map((value) => ({ value, label: value })),
      },
    ],
  },
];

const registry = createDashboardRegistry([
  {
    type: 'metric',
    title: 'KPI card',
    category: 'Summary',
    defaultSize: { width: 4, height: 2 },
    minSize: { width: 3, height: 2 },
  },
  {
    type: 'chart',
    title: 'Trend chart',
    category: 'Visualization',
    defaultSize: { width: 8, height: 3 },
    minSize: { width: 4, height: 3 },
    defaultConfig: { smooth: false, showPoints: true },
    migrateConfig: ({ config, dataBinding }) => ({
      config: {
        title: config.title ?? 'Trend chart',
        smooth: false,
        showPoints: true,
      },
      dataBinding,
    }),
  },
  {
    type: 'pivot',
    title: 'Pivot table',
    category: 'Details',
    defaultSize: { width: 4, height: 3 },
    minSize: { width: 4, height: 3 },
    defaultConfig: { gridLines: true },
    migrateConfig: ({ config, dataBinding }) => ({
      config: { title: config.title ?? 'Pivot table', gridLines: true },
      dataBinding,
    }),
  },
]);

const titleField = {
  key: 'title',
  label: 'Widget title',
  kind: 'text',
} as const;

const defaultBinding = {
  source: 'sales',
  dimensions: ['month'],
  measures: ['revenue'],
};

const widgets: Record<string, DashboardBuilderWidget> = {
  metric: {
    defaultBinding,
    render: (context) => <FinancialMetric {...context} />,
    fields: [titleField],
  },
  chart: {
    defaultBinding,
    render: (context) => <FinancialChart {...context} />,
    fields: [
      titleField,
      { key: 'smooth', label: 'Smooth line', kind: 'checkbox' },
      { key: 'showPoints', label: 'Show points', kind: 'checkbox' },
    ],
  },
  pivot: {
    defaultBinding,
    render: (context) => <FinancialPivot {...context} />,
    fields: [
      titleField,
      { key: 'gridLines', label: 'Table grid lines', kind: 'checkbox' },
    ],
  },
};

const empty: DashboardDocument = {
  id: 'financial-reporting',
  revision: 0,
  schemaVersion: 1,
  settings: { collision: 'push', columns: 12 },
  widgets: [],
};

const sample = applyDashboardCommands(
  empty,
  [
    {
      action: 'add',
      id: 'revenue',
      type: 'metric',
      config: { title: 'Total revenue' },
      dataBinding: { source: 'sales', measures: ['revenue'] },
    },
    {
      action: 'add',
      id: 'profit',
      type: 'metric',
      config: { title: 'Gross profit' },
      dataBinding: { source: 'sales', measures: ['profit'] },
    },
    {
      action: 'add',
      id: 'cost',
      type: 'metric',
      config: { title: 'Cost of sales' },
      dataBinding: { source: 'sales', measures: ['cost'] },
    },
    {
      action: 'add',
      id: 'trend',
      type: 'chart',
      config: { title: 'Monthly revenue', showPoints: true },
      dataBinding: {
        source: 'sales',
        dimensions: ['month'],
        measures: ['revenue'],
      },
    },
    {
      action: 'add',
      id: 'quarterly',
      type: 'pivot',
      config: { title: 'Quarterly profit', gridLines: true },
      dataBinding: {
        source: 'sales',
        dimensions: ['quarter'],
        measures: ['profit'],
      },
    },
  ],
  registry,
);

export function FinancialDashboardExample() {
  const [dashboard] = useState(() => createDashboard(sample, registry));
  const [mode, setMode] = useState<DashboardBuilderMode>('edit');
  return (
    <div class="rv-financial-dashboard">
      <DashboardBuilder
        ariaLabel="Financial reporting dashboard"
        dashboard={dashboard}
        registry={registry}
        widgets={widgets}
        dataSources={dataSources}
        mode={mode}
        onModeChange={setMode}
        stackBelow={540}
        templates={[
          { id: 'finance', title: 'Financial overview', document: sample },
          { id: 'blank', title: 'Blank dashboard', document: empty },
        ]}
        toolbar={(context) => <FinancialDashboardToolbar context={context} />}
      />
    </div>
  );
}
