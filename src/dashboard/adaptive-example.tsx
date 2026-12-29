import { h } from 'preact';
import { useState } from 'preact/hooks';
import {
  Button,
  Panel,
  WidgetGrid,
  type WidgetGridBindings,
} from '@revolist/ui/preact';

const reports = [
  {
    title: 'Ledger summary',
    x: 0,
    y: 0,
    width: 12,
    height: 1,
    sizeToContent: true,
  },
  { title: 'Cash position', x: 0, y: 1, width: 12, height: 1 },
];
const gridOptions = { rowHeight: 112 };

function LedgerSummary({ root }: WidgetGridBindings) {
  const [detail, setDetail] = useState(false);
  return (
    <article {...root} aria-label="Ledger summary">
      <div data-rv-content>
        <Panel>
          <strong>Ledger summary</strong>
          <div>
            <Button
              size="compact"
              aria-expanded={detail}
              onClick={() => setDetail(!detail)}
            >
              {detail ? 'Hide entries' : 'Show entries'}
            </Button>
          </div>
          {detail && (
            <dl>
              <dt>Opening balance</dt>
              <dd>$46,020</dd>
              <dt>Operating receipts</dt>
              <dd>$24,590</dd>
              <dt>Operating payments</dt>
              <dd>$12,300</dd>
            </dl>
          )}
        </Panel>
      </div>
    </article>
  );
}

export function AdaptiveExample() {
  const [layout, setLayout] = useState(reports);
  return (
    <WidgetGrid
      layout={layout}
      onLayoutChange={setLayout}
      options={gridOptions}
    >
      {(item, bindings) =>
        item.sizeToContent ? (
          <LedgerSummary {...bindings} />
        ) : (
          <article {...bindings.root} aria-label={item.title}>
            <Panel>
              <strong>{item.title}</strong>
              <p>$58,310</p>
            </Panel>
          </article>
        )
      }
    </WidgetGrid>
  );
}
