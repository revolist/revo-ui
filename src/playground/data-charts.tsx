import {
  AreaChart,
  BarChart,
  BrushRange,
  DistributionChart,
  LineChart,
} from '@revolist/ui/preact';
import { type Demo, choice, number, toggle } from './model';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const orderHistory = [42, 63, 55, 74, 82, 91];
const chartData = (june: number) =>
  months.map((label, index) => ({
    key: label,
    value: index === 5 ? june : orderHistory[index],
    tooltip: { title: label },
  }));
const chartFields = [
  number('june', 'June orders', 91, 0, 150),
  toggle('showGrid', 'Show grid', true),
  toggle('tooltip', 'Show tooltips', true),
];
const chartDetail = 'Adjust the latest month and explore the order history.';

export const charts: Record<string, Demo> = {
  'area-chart': {
    title: 'Order volume over time',
    detail: chartDetail,
    fields: chartFields,
    render: (p) => (
      <AreaChart
        data={chartData(p.june)}
        ariaLabel="Monthly orders"
        height={170}
        showGrid={p.showGrid}
        tooltip={p.tooltip}
      />
    ),
  },
  'bar-chart': {
    title: 'Monthly order comparison',
    detail: chartDetail,
    fields: chartFields,
    render: (p) => (
      <BarChart
        data={chartData(p.june)}
        ariaLabel="Monthly orders"
        height={170}
        showGrid={p.showGrid}
        tooltip={p.tooltip}
      />
    ),
  },
  'line-chart': {
    title: 'Monthly order trend',
    detail: chartDetail,
    fields: chartFields,
    render: (p) => (
      <LineChart
        data={chartData(p.june)}
        ariaLabel="Monthly orders"
        height={170}
        showGrid={p.showGrid}
        tooltip={p.tooltip}
      />
    ),
  },
  'distribution-chart': {
    title: 'Monthly order distribution',
    detail: 'Compare the same data in two chart types.',
    fields: [
      choice('type', 'Chart type', ['bar', 'line'], 'bar'),
      toggle('showGrid', 'Show grid', true),
      number('june', 'June orders', 91, 0, 150),
    ],
    render: (p) => (
      <DistributionChart
        type={p.type}
        data={chartData(p.june)}
        ariaLabel="Monthly orders"
        height={170}
        showGrid={p.showGrid}
      />
    ),
  },
  'brush-range': {
    title: 'Filter months',
    detail: 'Drag either handle to select a month range.',
    fields: [
      number('from', 'Start month', 2, 1, 6),
      number('to', 'End month', 5, 1, 6),
      toggle('showChart', 'Show distribution', true),
    ],
    render: (p, set) => {
      const from = Math.min(p.from, p.to);
      const to = Math.max(p.from, p.to);
      return (
        <BrushRange
          chart={
            p.showChart
              ? {
                  data: chartData(91),
                  ariaLabel: 'Monthly orders',
                  height: 110,
                }
              : undefined
          }
          slider={{
            min: 1,
            max: 6,
            fromValue: from,
            toValue: to,
            fromAriaLabel: 'Start month',
            toAriaLabel: 'End month',
            onRangeChange: ({ fromValue, toValue }) =>
              set({ from: fromValue, to: toValue }),
          }}
          startLabel="Jan"
          selectionLabel={`${months[from - 1]}–${months[to - 1]}`}
          endLabel="Jun"
        />
      );
    },
  },
};
