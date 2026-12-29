import { h } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  Button,
  SvgButton,
  Toolbar,
  Tooltip,
  WidgetGrid,
  type WidgetGridBindings,
  type WidgetGridItem,
} from '@revolist/ui/preact';
import { Select } from '@revolist/ui/select';
import type { DashboardGapFill } from '@revolist/ui/native';
import '@revolist/ui/styles.css';
import './widget-examples.css';

type EmptyWidget = WidgetGridItem & { title: string };

const sampleWidgets: EmptyWidget[] = [
  { title: 'Card 1', x: 0, y: 0, width: 4, height: 2 },
  { title: 'Card 2', x: 8, y: 0, width: 4 },
  { title: 'Card 3', x: 0, y: 4, height: 2 },
  { title: 'Card 4', x: 4, y: 4, width: 4, height: 2 },
  { title: 'Card 5', x: 8, y: 4, width: 4, height: 2 },
].map((widget) => ({ ...widget, minWidth: 3 }));

type Dimension = 'width' | 'height';
const widgetKey = (widget: EmptyWidget) => widget.title;

function SizeButton({
  title,
  dimension,
  value,
  clear,
}: {
  title: string;
  dimension: Dimension;
  value?: number;
  clear: (dimension: Dimension) => void;
}) {
  const automatic = value === undefined;
  const unit = dimension === 'width' ? 'col' : 'row';
  const label = automatic
    ? `Auto ${dimension}`
    : `${value} ${unit}${value === 1 ? '' : 's'}`;
  return (
    <Tooltip
      text={
        automatic
          ? `Resize the card to set its ${dimension}`
          : `Set ${dimension} to Auto`
      }
    >
      <Button
        className="widget-example-dimension"
        size="compact"
        variant="ghost"
        aria-label={
          automatic
            ? `${label}. ${title} uses automatic ${dimension}`
            : `${label}. Set ${dimension} to Auto for ${title}`
        }
        aria-disabled={automatic}
        onClick={() => {
          if (!automatic) {
            clear(dimension);
          }
        }}
      >
        <span class="widget-example-dimension-label">{label}</span>
      </Button>
    </Tooltip>
  );
}

const grip =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M7 20 20 7m-6 13 6-6"/></svg>';

type CardSizeProps = Pick<EmptyWidget, 'title' | 'width' | 'height'> & {
  clear: (dimension: Dimension) => void;
};

function CardSize({ title, width, height, clear }: CardSizeProps) {
  return (
    <div class="widget-example-size">
      <SizeButton title={title} dimension="width" value={width} clear={clear} />
      <span aria-hidden="true">·</span>
      <SizeButton
        title={title}
        dimension="height"
        value={height}
        clear={clear}
      />
    </div>
  );
}

function EmptyCard({
  title,
  width,
  height,
  root,
  move,
  resize,
  clear,
}: WidgetGridBindings & CardSizeProps) {
  return (
    <article
      {...root}
      data-rv-card
      class="widget-example-empty"
      aria-label={title}
    >
      <div class="widget-example-card-info">
        <Button
          {...move}
          size="compact"
          variant="ghost"
          aria-label={`Move ${title}`}
        >
          {title}
        </Button>
        <CardSize title={title} width={width} height={height} clear={clear} />
      </div>
      <SvgButton
        data-rv-resize="w"
        className="widget-example-edge widget-example-edge-west"
        label={`Resize left edge of ${title}`}
      />
      <SvgButton
        data-rv-resize="n"
        className="widget-example-edge widget-example-edge-north"
        label={`Resize top edge of ${title}`}
      />
      <div class="widget-example-resize">
        <Tooltip text="Drag or use arrow keys to resize">
          <SvgButton {...resize} icon={grip} label={`Resize ${title}`} />
        </Tooltip>
      </div>
    </article>
  );
}

function useCardLayouts() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [desktop, setDesktop] = useState(sampleWidgets);
  const [phone, setPhone] = useState(sampleWidgets);
  const [stack, setStack] = useState(false);
  useLayoutEffect(() => {
    const host = hostRef.current!;
    const sync = () => setStack(host.clientWidth < 540);
    const observer = new ResizeObserver(sync);
    observer.observe(host);
    sync();
    return () => observer.disconnect();
  }, []);
  return {
    hostRef,
    layout: stack ? phone : desktop,
    setLayout: stack ? setPhone : setDesktop,
    stack,
  };
}

export function EmptyCards() {
  const { hostRef, layout, setLayout, stack } = useCardLayouts();
  const [gapFill, setGapFill] = useState<DashboardGapFill>('both');

  function clearSize(widget: EmptyWidget, dimension: Dimension) {
    setLayout((current) =>
      current.map((item) =>
        item === widget ? { ...item, [dimension]: undefined } : item,
      ),
    );
  }

  return (
    <div class="widget-example widget-gap-example">
      <Toolbar
        className="widget-example-toolbar"
        label="Empty card layout controls"
      >
        <label class="widget-example-fill">
          <span>Fill gaps</span>
          <Select
            aria-label="Fill gaps"
            value={gapFill}
            onValueChange={(value) => setGapFill(value as DashboardGapFill)}
          >
            <option value="off">Off</option>
            <option value="horizontal">Horizontal</option>
            <option value="vertical">Vertical</option>
            <option value="both">Both</option>
          </Select>
        </label>
      </Toolbar>
      <WidgetGrid
        hostRef={hostRef}
        layout={layout}
        onLayoutChange={setLayout}
        getKey={widgetKey}
        options={{
          gapFill,
          float: true,
          rowHeight: stack ? 56 : 48,
          stackBelow: 540,
          gap: 12,
        }}
      >
        {(widget, bindings) => (
          <EmptyCard
            {...widget}
            {...bindings}
            clear={(dimension) => clearSize(widget, dimension)}
          />
        )}
      </WidgetGrid>
    </div>
  );
}
