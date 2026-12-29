import { h } from 'preact';
import { useState } from 'preact/hooks';
import {
  Button,
  Panel,
  Toolbar,
  WidgetGrid,
  type WidgetGridBindings,
  type WidgetGridItem,
} from '@revolist/ui/preact';
import '@revolist/ui/styles.css';

const sampleWidgets = [
  {
    title: 'Total revenue',
    value: '$128,400',
    x: 0,
    y: 0,
    width: 6,
    height: 2,
  },
  { title: 'Orders', value: '846', x: 6, y: 0, width: 6, height: 2 },
] satisfies (WidgetGridItem & { title: string; value: string })[];

type SampleWidget = (typeof sampleWidgets)[number];

function OrderCard({
  widget,
  bindings,
}: {
  widget: SampleWidget;
  bindings: WidgetGridBindings;
}) {
  const [detail, showDetail] = useState(false);
  return (
    <article {...bindings.root} aria-label={widget.title}>
      <Panel>
        <header>
          <strong>{widget.title}</strong>
        </header>
        <p>
          {widget.value} {detail && 'completed this period'}
        </p>
        <Toolbar label="Order card controls">
          <Button size="compact" {...bindings.move}>
            Move orders
          </Button>
          <Button
            size="compact"
            aria-pressed={detail}
            onClick={() => showDetail(!detail)}
          >
            Details
          </Button>
        </Toolbar>
      </Panel>
    </article>
  );
}

export function ReportWidgets() {
  const [layout, setLayout] = useState(sampleWidgets);
  return (
    <>
      <Toolbar label="Layout controls">
        <Button onClick={() => setLayout(sampleWidgets)}>Reset layout</Button>
      </Toolbar>
      <WidgetGrid layout={layout} onLayoutChange={setLayout}>
        {(widget, bindings) =>
          widget.title === 'Orders' ? (
            <OrderCard widget={widget} bindings={bindings} />
          ) : (
            <article {...bindings.root} aria-label={widget.title}>
              <Panel>
                <header>
                  <Button size="compact" {...bindings.move}>
                    {widget.title}
                  </Button>
                </header>
                <p>
                  <strong>{widget.value}</strong>
                </p>
                <Button size="compact" {...bindings.resize}>
                  Resize revenue
                </Button>
              </Panel>
            </article>
          )
        }
      </WidgetGrid>
    </>
  );
}
