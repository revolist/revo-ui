import { h } from 'preact';
import { useState } from 'preact/hooks';
import { AreaChart, Badge, DonutChart, Tooltip } from '@revolist/ui/preact';
import { ButtonControl as Button } from '@revolist/ui/native-control';
import {
  type Kind,
  type Sales,
  definitions,
  integer,
  money,
  percent,
} from './data';
import { Icon } from './icons';

const colors = [
  'var(--rv-ui-accent)',
  'var(--shade-2)',
  'var(--shade-3)',
  'var(--shade-4)',
];
function Delta({
  value,
  points = false,
  inverse = false,
}: {
  value: number;
  points?: boolean;
  inverse?: boolean;
}) {
  const direction = value < 0 ? 'Decrease' : 'Increase';
  const loss = inverse ? value > 0 : value < 0;
  return (
    <Badge
      variant="neutral"
      className={loss ? 'sales-delta is-loss' : 'sales-delta'}
    >
      <Icon name={value >= 0 ? 'up' : 'down'} />
      <span class="sales-live">{value === 0 ? 'Unchanged' : direction} </span>
      {Math.abs(value).toFixed(1)}
      {points ? ' pp' : '%'}
    </Badge>
  );
}
function Metric({
  kind,
  report,
}: {
  kind: Exclude<keyof Sales['current'], 'target'>;
  report: Sales;
}) {
  const { current, prior, rows } = report;
  const rate = kind === 'margin' || kind === 'budget';
  const amount = kind === 'orders' ? integer : money;
  const format = rate ? percent : amount;
  const change = rate
    ? current[kind] - prior[kind]
    : (current[kind] / prior[kind] - 1) * 100;
  const floor = Math.min(...rows.map((r) => r[kind])) * 0.93;
  const data = rows.map((r) => ({
    key: r.month,
    value: r[kind] - floor,
    tooltip: { title: r.month, details: [format(r[kind])] },
  }));
  return (
    <div class="sales-metric">
      <strong>{format(current[kind])}</strong>
      <div>
        <Delta value={change} points={rate} inverse={kind === 'cost'} />
        <span>vs. 2024</span>
      </div>
      <AreaChart
        data={data}
        height={48}
        ariaLabel={definitions[kind][0]}
        areaFill="gradient"
        showPoints={false}
        interpolation="smooth"
      />
    </div>
  );
}
function Scale({ volume }: { volume: boolean }) {
  return (
    <>
      {[4, 3, 2, 1, 0].map((t) => (
        <div class="sales-tick" key={t} style={{ bottom: t * 25 + '%' }}>
          <span>{volume ? integer(t * 500) : '$' + t * 80 + 'k'}</span>
        </div>
      ))}
    </>
  );
}
function Trend({ report, volume }: { report: Sales; volume: boolean }) {
  const [selected, setSelected] = useState<string>();
  const { rows } = report;
  const top = volume ? 2000 : 320000;
  const label = volume ? 'Orders' : 'Actual';
  const value = (r: Sales['rows'][number]) => (volume ? r.orders : r.revenue);
  const format = volume ? integer : money;
  const choice = rows.find((r) => r.month === selected);
  return (
    <div class="sales-plot" onMouseLeave={() => setSelected(undefined)}>
      <div class="sales-key">
        <i />
        {label}
        {!volume && (
          <>
            <i />
            Budget
          </>
        )}
        {choice && (
          <strong>
            {choice.month} · {format(value(choice))}
            {!volume && ' / ' + money(choice.target)}
          </strong>
        )}
      </div>
      <div class="sales-chart-scroll">
        <div class="sales-bars">
          <Scale volume={volume} />
          {rows.map((r) => {
            const details = volume
              ? integer(r.orders)
              : money(r.revenue) + ' actual, ' + money(r.target) + ' budget';
            return (
              <Button
                unstyled
                key={r.month}
                class="sales-bar"
                aria-label={r.month + ' ' + details}
                onClick={() => setSelected(r.month)}
                onMouseEnter={() => setSelected(r.month)}
                onFocus={() => setSelected(r.month)}
                onBlur={() => setSelected(undefined)}
              >
                <i style={{ height: (value(r) / top) * 100 + '%' }} />
                {!volume && (
                  <i style={{ height: (r.target / top) * 100 + '%' }} />
                )}
                <span>{r.month}</span>
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
function Channels({ report }: { report: Sales }) {
  const data = ['Direct', 'Partners', 'Marketplace', 'Retail'].map(
    (key, i) => ({
      key,
      value: report.channels[i],
      tooltip: { title: key, details: [money(report.channels[i])] },
    }),
  );
  return (
    <div class="sales-channels">
      <DonutChart
        data={data}
        sliceColors={colors}
        height={176}
        centerLabel={'$' + (report.current.revenue / 1e6).toFixed(2) + 'M'}
        ariaLabel="Revenue by channel"
      />
      <div>
        {data.map(({ key }, i) => (
          <div class="sales-share" key={key}>
            <i style={{ background: colors[i] }} />
            {key}
            <b>{report.shares[i]}%</b>
          </div>
        ))}
      </div>
    </div>
  );
}
function Products({ report }: { report: Sales }) {
  const [sort, setSort] = useState<'orders' | 'revenue' | 'growth' | 'margin'>(
    'revenue',
  );
  const [asc, setAsc] = useState(false);
  const direction = asc ? 'ascending' : 'descending';
  const rows = [...report.products].sort(
    (a, b) => (a[sort] - b[sort]) * (asc ? 1 : -1),
  );
  return (
    <div class="sales-scroll">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            {(['orders', 'revenue', 'margin', 'growth'] as const).map((key) => (
              <th key={key} aria-sort={sort === key ? direction : 'none'}>
                <Button
                  unstyled
                  onClick={() => {
                    setSort(key);
                    setAsc(sort === key && !asc);
                  }}
                >
                  {key === 'growth'
                    ? 'YoY'
                    : key[0].toUpperCase() + key.slice(1)}
                  {sort === key && (asc ? ' ↑' : ' ↓')}
                </Button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td>{integer(p.orders)}</td>
              <td>{money(p.revenue)}</td>
              <td>{percent(p.margin)}</td>
              <td>
                <Delta value={p.growth} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Regions({ report }: { report: Sales }) {
  return (
    <div class="sales-regions">
      {['North America', 'Europe', 'Asia Pacific', 'Latin America'].map(
        (name, i) => {
          const actual = report.regions[i],
            target = report.targets[i];
          return (
            <div key={name}>
              <div>
                {name}
                <strong>{money(actual)}</strong>
                <span>{Math.round((actual / target) * 100)}%</span>
              </div>
              <Tooltip text={'Target ' + money(target)} delay={350}>
                <div
                  class="sales-track"
                  role="img"
                  tabIndex={0}
                  aria-label={
                    name +
                    ' target ' +
                    money(target) +
                    ', actual ' +
                    money(actual)
                  }
                >
                  <i style={{ width: (actual / target) * 80 + '%' }} />
                </div>
              </Tooltip>
            </div>
          );
        },
      )}
    </div>
  );
}
export function Report({ kind, report }: { kind: Kind; report: Sales }) {
  switch (kind) {
    case 'trend':
    case 'volume':
      return <Trend report={report} volume={kind === 'volume'} />;
    case 'products':
      return <Products report={report} />;
    case 'regions':
      return <Regions report={report} />;
    case 'channels':
      return <Channels report={report} />;
    default:
      return <Metric kind={kind} report={report} />;
  }
}
