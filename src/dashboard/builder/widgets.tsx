import { h } from 'preact';
import { AreaChart } from '@revolist/ui/preact';
import type { DashboardWidgetViewContext } from '../../../package/dashboard/builder';
import { money, periods, sales } from '../data';

export const measures = [
  { value: 'revenue', label: 'Revenue' },
  { value: 'profit', label: 'Gross profit' },
  { value: 'cost', label: 'Cost of sales' },
] as const;

function report({ widget, document }: DashboardWidgetViewContext) {
  const { dataBinding, config } = widget;
  const selection = document.filters?.find(
    (filter) =>
      filter.source === (dataBinding?.source ?? 'sales') &&
      filter.field === 'period',
  )?.value;
  const period = periods.find((item) => item === selection) ?? periods[0];
  const measure =
    measures.find((item) => item.value === dataBinding?.measures?.[0]) ??
    measures[0];
  const result = sales(period);
  const grouping = dataBinding?.dimensions?.[0] ?? 'month';
  const columns =
    grouping === 'quarter'
      ? quarters(result.rows, measure.value)
      : result.rows.map((row) => ({
          name: row.month,
          value: row[measure.value],
        }));
  return {
    result,
    columns,
    measure: measure.label,
    field: measure.value,
    grouping,
    period,
    gridLines: config.gridLines !== false,
  };
}

function quarters(
  rows: ReturnType<typeof sales>['rows'],
  field: (typeof measures)[number]['value'],
) {
  const names = ['JanFebMar', 'AprMayJun', 'JulAugSep', 'OctNovDec'];
  return names
    .map((items, index) => {
      const matched = rows.filter((row) => items.includes(row.month));
      return {
        name: `Q${index + 1}`,
        value: matched.reduce((sum, row) => sum + row[field], 0),
        visible: matched.length > 0,
      };
    })
    .filter((item) => item.visible);
}

export function FinancialMetric(context: DashboardWidgetViewContext) {
  const { result, measure, field, period } = report(context);
  return (
    <div class="rv-financial-metric">
      <strong>{money(result.current[field])}</strong>
      <span>
        {measure} · {period}
      </span>
    </div>
  );
}

export function FinancialChart(context: DashboardWidgetViewContext) {
  const { columns, field, measure } = report(context);
  const interpolation =
    context.widget.config.smooth === true ? 'smooth' : 'linear';
  return (
    <AreaChart
      ariaLabel={`${measure} trend`}
      height={125}
      showGrid
      showLabels
      areaFill="gradient"
      tooltipIndicator="line"
      interpolation={interpolation}
      showPoints={context.widget.config.showPoints !== false}
      data={columns.map(({ name, value }) => ({
        key: name,
        value,
        tooltip: { title: name, details: [`${field}: ${money(value)}`] },
      }))}
    />
  );
}

/** Calculate the selected financial subtotal by month or quarter. */
export function FinancialPivot(context: DashboardWidgetViewContext) {
  const { grouping, columns, measure, result, field, gridLines } =
    report(context);
  return (
    <table class="rv-financial-pivot" data-grid-lines={gridLines}>
      <thead>
        <tr>
          <th scope="col">{grouping === 'quarter' ? 'Quarter' : 'Month'}</th>
          <th scope="col">{measure}</th>
        </tr>
      </thead>
      <tbody>
        {columns.map(({ name, value }) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{money(value)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Total</th>
          <td>{money(result.current[field])}</td>
        </tr>
      </tfoot>
    </table>
  );
}
