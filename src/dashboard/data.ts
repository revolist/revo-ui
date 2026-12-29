import { addDashboardWidget, type DashboardWidget } from '@revolist/ui/native';

export const definitions = {
  revenue: ['Total revenue', 3, 2],
  margin: ['Gross margin', 3, 2],
  orders: ['Orders', 3, 2],
  average: ['Average order value', 3, 2],
  trend: ['Revenue vs. budget', 8, 4],
  channels: ['Revenue by channel', 4, 4],
  products: ['Product performance', 8, 4],
  regions: ['Regional targets', 4, 4],
  profit: ['Gross profit', 3, 2],
  budget: ['Budget attainment', 3, 2],
  volume: ['Monthly orders', 8, 4],
  cost: ['Cost of sales', 3, 2],
} as const;
export type Kind = keyof typeof definitions;
export const kinds = Object.keys(definitions) as Kind[];
export const kindOf = (item: DashboardWidget) => item.id.split(':')[0] as Kind;

export function createWidget(kind: Kind, id: string) {
  const [, width, height] = definitions[kind];
  return {
    id,
    width,
    height,
    minHeight: height,
    minWidth: width === 8 ? 5 : 3,
    maxHeight: height === 2 ? 4 : 9,
  };
}
export function defaultLayout() {
  let layout: DashboardWidget[] = [];
  for (const kind of kinds.slice(0, 8)) {
    layout = addDashboardWidget<DashboardWidget>(
      layout,
      createWidget(kind, kind),
    );
  }
  return layout;
}
export const periods = ['Full year 2025', 'Jan – Jun 2025', 'Jul – Dec 2025'];
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const actual = [143, 182, 156, 214, 188, 234, 201, 253, 222, 277, 242, 306];
const plan = [159, 166, 191, 187, 172, 211, 228, 209, 196, 241, 269, 266];
const orders = [
  1184, 1254, 1112, 1506, 1302, 1480, 1231, 1657, 1418, 1836, 1705, 1923,
];
const margins = [41, 39, 43, 41, 46, 40, 44, 43, 48, 42, 45, 47];
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
export const percent = (n: number) => n.toFixed(1) + '%';
export const integer = (n: number) => Math.round(n).toLocaleString('en-US');

function monthly(i: number, prior: boolean) {
  const revenue = actual[i] * 1000 * (prior ? 0.79 + (i % 4) * 0.042 : 1);
  const target = plan[i] * 1000 * (prior ? 0.91 : 1);
  const margin = margins[i] - (prior ? 2.3 : 0);
  const profit = Math.round((revenue * margin) / 100);
  const count = orders[i] - (prior ? (i % 3) * 91 + 16 : 0);
  return {
    month: months[i],
    revenue: Math.round(revenue),
    target,
    margin,
    profit,
    orders: count,
    average: revenue / count,
    budget: (revenue / target) * 100,
    cost: revenue - profit,
  };
}

function totals(rows: ReturnType<typeof monthly>[]) {
  const revenue = sum(rows.map((r) => r.revenue));
  const profit = sum(rows.map((r) => r.profit));
  const orders = sum(rows.map((r) => r.orders));
  const target = sum(rows.map((r) => r.target));
  return {
    revenue,
    profit,
    orders,
    target,
    margin: (profit / revenue) * 100,
    average: revenue / orders,
    budget: (revenue / target) * 100,
    cost: revenue - profit,
  };
}

// Allocate integer amounts by cumulative share so the last dollar and order reconcile.
function allocate(value: number, weights: number[]) {
  let prev = 0,
    weight = 0;
  return weights.map((part) => {
    weight += part;
    const total = Math.round((value * weight) / sum(weights));
    const amount = total - prev;
    prev = total;
    return amount;
  });
}
export function sales(period: string) {
  const start = period === periods[2] ? 6 : 0;
  const count = period === periods[0] ? 12 : 6;
  const rows = Array.from({ length: count }, (_, i) =>
    monthly(start + i, false),
  );
  const current = totals(rows);
  const prior = totals(rows.map((_, i) => monthly(start + i, true)));
  const firstHalf = sum(
    rows.filter((r) => months.indexOf(r.month) < 6).map((r) => r.revenue),
  );
  const later = allocate(current.revenue - firstHalf, [44, 32, 16, 8]);
  const channels = allocate(firstHalf, [46, 28, 17, 9]).map(
    (value, i) => value + later[i],
  );
  const regions = allocate(current.revenue, [39, 27, 21, 13]);
  const targets = allocate(current.target, [35, 29, 19, 17]);
  const revenue = allocate(current.revenue, [34, 26, 19, 13, 8]);
  const orders = allocate(current.orders, [28, 25, 24, 16, 7]);
  const profit = allocate(current.profit, [36, 24, 20, 11, 9]);
  const previous = allocate(prior.revenue, [31, 24, 24, 14, 7]);
  const products = [
    'Workspace Pro',
    'Analytics Suite',
    'Cloud Storage',
    'Team Essentials',
    'Support Plus',
  ].map((name, i) => ({
    name,
    revenue: revenue[i],
    orders: orders[i],
    margin: (profit[i] / revenue[i]) * 100,
    growth: (revenue[i] / previous[i] - 1) * 100,
  }));
  const shares = allocate(100, channels);
  return { rows, current, prior, channels, shares, regions, targets, products };
}
export type Sales = ReturnType<typeof sales>;
