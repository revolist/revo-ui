import { h } from 'preact';
import { useState } from 'preact/hooks';
import {
  Badge,
  Button,
  Panel,
  DonutChart,
  Switch,
  WidgetGrid,
  type WidgetGridBindings,
  type WidgetGridItem,
} from '@revolist/ui/preact';
import '@revolist/ui/styles.css';
import './widget-examples.css';

type Card = WidgetGridItem & { kind: 'panel' | 'header' | 'custom' };

const cards: Card[] = [
  { kind: 'panel' },
  { kind: 'header', noResize: true },
  { kind: 'custom' },
];

function RevenueCard({ root, move, resize }: WidgetGridBindings) {
  return (
    <article {...root} aria-label="Revenue">
      <Panel className="widget-example-panel">
        <Button
          {...move}
          size="compact"
          variant="ghost"
          aria-label="Move revenue"
        >
          Revenue
        </Button>
        <div class="widget-example-value">$128,400</div>
        <Button
          {...resize}
          size="compact"
          variant="ghost"
          aria-label="Resize revenue"
        >
          Resize
        </Button>
      </Panel>
    </article>
  );
}

function InvoiceCard({ root, move }: WidgetGridBindings) {
  const [overdue, setOverdue] = useState(false);
  return (
    <article {...root} aria-label="Invoice queue">
      <Panel className="widget-example-panel">
        <header class="widget-example-header">
          <strong>Invoice queue</strong>
          <Badge variant="neutral">{overdue ? '2 overdue' : '7 open'}</Badge>
        </header>
        <Switch label="Overdue only" checked={overdue} onChange={setOverdue} />
        <Button
          {...move}
          size="compact"
          variant="ghost"
          aria-label="Move invoice queue"
        >
          Move
        </Button>
      </Panel>
    </article>
  );
}

const storage = [
  { key: 'used', value: 68, tooltip: { title: 'Used', details: ['68 GB'] } },
  {
    key: 'free',
    value: 32,
    tooltip: { title: 'Available', details: ['32 GB'] },
  },
];

function StorageCard({ root, move, resize }: WidgetGridBindings) {
  return (
    <article {...root} class="widget-example-custom" aria-label="Storage usage">
      <header>
        <strong>Storage usage</strong>
      </header>
      <div class="widget-example-chart">
        <DonutChart
          className="widget-example-donut"
          data={storage}
          height={88}
          ariaLabel="Storage allocation"
          centerLabel="68%"
          sliceColors={['var(--rv-ui-accent)', 'var(--rv-ui-border)']}
        />
        <small>68 GB of 100 GB used</small>
      </div>
      <footer class="widget-example-footer">
        <Button
          {...move}
          size="compact"
          variant="ghost"
          aria-label="Move storage usage"
        >
          Move
        </Button>
        <Button
          {...resize}
          size="compact"
          variant="ghost"
          aria-label="Resize storage usage"
        >
          Resize
        </Button>
      </footer>
    </article>
  );
}

const cardViews = {
  panel: RevenueCard,
  header: InvoiceCard,
  custom: StorageCard,
};

export function CardCustomization() {
  const [layout, setLayout] = useState<readonly Card[]>(cards);
  return (
    <WidgetGrid
      className="widget-example"
      layout={layout}
      onLayoutChange={setLayout}
      options={{ rowHeight: 88, gap: 12, stackBelow: 660 }}
    >
      {({ kind }, bindings) => {
        const CardView = cardViews[kind];
        return <CardView {...bindings} />;
      }}
    </WidgetGrid>
  );
}
