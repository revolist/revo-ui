export const widgetGridUsage = `const sampleWidgets = [
  { title: 'Total revenue', value: '$128,400' },
  { title: 'Orders', value: '846' },
];

function ReportWidgets() {
  const [layout, setLayout] = useState(sampleWidgets);

  return (
    <WidgetGrid layout={layout} onLayoutChange={setLayout} options={{ columns: 8 }}>
      {(widget, { root, move, resize }) => (
        <article {...root} data-rv-card>
          <Button {...move}>{widget.title}</Button>
          <strong>{widget.value}</strong>
          <Button {...resize}>Resize</Button>
        </article>
      )}
    </WidgetGrid>
  );
}`;

export const emptyCardsUsage = `const sampleWidgets = [
  { title: 'Card 1', x: 0, y: 0 },
  { title: 'Card 2', x: 8, y: 0 },
  { title: 'Card 3', y: 4 },
  { title: 'Card 4', y: 4 },
  { title: 'Card 5', y: 4 },
].map((widget) => ({ ...widget, width: 4, height: 2 }));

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

export const cardCustomizationUsage = `const cards = [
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
