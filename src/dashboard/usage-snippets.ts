export const widgetGridUsage = `const sampleWidgets = [
  {
    title: 'Total revenue',
    width: 3,
    height: 2,
    content: <strong>$2,618,000</strong>,
  },
  {
    title: 'Gross margin',
    width: 3,
    height: 2,
    content: <strong>43.4%</strong>,
  },
  { title: 'Orders', width: 3, height: 2, content: <strong>17,608</strong> },
  {
    title: 'Average order value',
    width: 3,
    height: 2,
    content: <strong>$149</strong>,
  },
  {
    title: 'Revenue vs. budget',
    width: 8,
    height: 4,
    content: <RevenueBudget />,
  },
  {
    title: 'Revenue by channel',
    width: 4,
    height: 4,
    content: <RevenueChannels />,
  },
  {
    title: 'Product performance',
    width: 8,
    height: 4,
    content: <ProductPerformance />,
  },
  {
    title: 'Regional targets',
    width: 4,
    height: 4,
    content: <RegionalTargets />,
  },
];

export function ReportWidgets() {
  const [layout, setLayout] = useState(sampleWidgets);
  return (
    <WidgetGrid layout={layout} onLayoutChange={setLayout}>
      {(widget, { root, move, resize }) => (
        <article
          {...root}
          data-rv-card
          aria-label={widget.title}
          style={{ overflow: 'auto' }}
        >
          <Button {...move}>{widget.title}</Button>
          <div>{widget.content}</div>
          <Button {...resize} aria-label={'Resize ' + widget.title}>
            Resize
          </Button>
        </article>
      )}
    </WidgetGrid>
  );
}

function RevenueBudget() {
  const months = [
    { month: 'Jan', actual: 143, budget: 159 },
    { month: 'Feb', actual: 182, budget: 166 },
    { month: 'Mar', actual: 156, budget: 191 },
  ];
  return (
    <BarChart
      ariaLabel="Revenue vs. budget in thousands of dollars"
      height={120}
      showLabels
      data={months.map(({ month, actual }) => ({
        key: month,
        value: actual,
        tooltip: { title: month },
      }))}
      series={[
        {
          key: 'actual',
          label: 'Actual',
          values: months.map((row) => row.actual),
        },
        {
          key: 'budget',
          label: 'Budget',
          values: months.map((row) => row.budget),
        },
      ]}
    />
  );
}

function RevenueChannels() {
  const shares = { Direct: 45, Partners: 30, Marketplace: 17, Retail: 8 };
  return (
    <DonutChart
      ariaLabel="Revenue by channel, $2.62M total"
      centerLabel="$2.62M"
      height={112}
      data={Object.entries(shares).map(([title, value]) => ({
        key: title,
        value,
        tooltip: { title, details: [value + '%'] },
      }))}
    />
  );
}

function ProductPerformance() {
  const columns = ['Product', 'Orders', 'Revenue', 'Margin', 'YoY'];
  const products = [
    ['Workspace Pro', '4,930', '$890,120', '46.0%', '+27.9%'],
    ['Cloud Storage', '4,226', '$497,420', '45.7%', '−7.7%'],
  ];
  return (
    <table aria-label="Product performance">
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {products.map(([name, ...values]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {values.map((value, index) => (
              <td key={columns[index + 1]}>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RegionalTargets() {
  const regions = [
    { name: 'North America', revenue: '$1,021,020', percent: 117 },
    { name: 'Europe', revenue: '$706,860', percent: 98 },
    { name: 'Asia Pacific', revenue: '$549,780', percent: 116 },
    { name: 'Latin America', revenue: '$340,340', percent: 80 },
  ];
  return regions.map(({ name, revenue, percent }) => (
    <div key={name}>
      {name} · {revenue} · {percent}%
      <ProgressBar
        value={percent}
        max={125}
        ariaLabel={name + ' percent of target'}
      />
    </div>
  ));
}`;

export const emptyCardsUsage = `const sampleWidgets = [
  { title: 'Card 1', x: 0, y: 0, width: 4, height: 2 },
  { title: 'Card 2', x: 8, y: 0, width: 4 },
  { title: 'Card 3', x: 0, y: 4, height: 2 },
  { title: 'Card 4', x: 4, y: 4, width: 4, height: 2 },
  { title: 'Card 5', x: 8, y: 4, width: 4, height: 2 },
];

function EmptyCards() {
  const [layout, setLayout] = useState(sampleWidgets);

  return (
    <WidgetGrid
      layout={layout}
      onLayoutChange={setLayout}
      options={{ gapFill: 'both', float: true }}
    >
      {(widget, { root, move, resize }) => (
        <article {...root} data-rv-card>
          <Button {...move}>{widget.title}</Button>
          <Button {...resize}>Resize</Button>
        </article>
      )}
    </WidgetGrid>
  );
}`;

export const cardCustomizationUsage = `type Card = WidgetGridItem & { kind: 'panel' | 'header' | 'custom' };

const cards: Card[] = [
  { kind: 'panel' },
  { kind: 'header', noResize: true },
  { kind: 'custom' },
];

const cardViews = {
  panel: RevenueCard,
  header: InvoiceCard,
  custom: StorageCard,
};

function CardCustomization() {
  const [layout, setLayout] = useState(cards);

  return (
    <WidgetGrid layout={layout} onLayoutChange={setLayout}>
      {({ kind }, bindings) => {
        const Card = cardViews[kind];
        return <Card {...bindings} />;
      }}
    </WidgetGrid>
  );
}

// Apply root to your card and put the handles where you want them.
function StorageCard({ root, move, resize }: WidgetGridBindings) {
  return (
    <article {...root}>
      <h3>Storage usage</h3>
      <DonutChart
        ariaLabel="Storage allocation"
        centerLabel="68%"
        data={[
          { key: 'used', value: 68, tooltip: { title: 'Used' } },
          { key: 'free', value: 32, tooltip: { title: 'Available' } },
        ]}
      />
      <p>68 GB of 100 GB used</p>
      <Button {...move}>Move</Button>
      <Button {...resize}>Resize</Button>
    </article>
  );
}`;
