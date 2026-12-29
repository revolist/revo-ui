import { h } from 'preact';
import { useState } from 'preact/hooks';
import {
  Button,
  SvgButton,
  Toolbar,
  Tooltip,
  WidgetGrid,
  type WidgetGridBindings,
} from '@revolist/ui/preact';
import { Select } from '@revolist/ui/select';
import type { DashboardGapFill } from '@revolist/ui/native';
import '@revolist/ui/styles.css';
import './widget-examples.css';

const sampleWidgets = [
  { title: 'Card 1', x: 0, y: 0, width: 4, height: 2 },
  { title: 'Card 2', x: 8, y: 0, width: 4 },
  { title: 'Card 3', x: 0, y: 4, height: 2 },
  { title: 'Card 4', x: 4, y: 4, width: 4, height: 2 },
  { title: 'Card 5', x: 8, y: 4, width: 4, height: 2 },
].map((widget) => ({ ...widget, minWidth: 3 }));

const grip =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M7 20 20 7m-6 13 6-6"/></svg>';

function EmptyCard({
  title,
  width,
  height,
  root,
  move,
  resize,
}: WidgetGridBindings & { title: string; width?: number; height?: number }) {
  const widthLabel =
    width === undefined
      ? 'Auto width'
      : `${width} ${width === 1 ? 'col' : 'cols'}`;
  const heightLabel =
    height === undefined
      ? 'Auto height'
      : `${height} ${height === 1 ? 'row' : 'rows'}`;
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
        <small>
          {widthLabel} · {heightLabel}
        </small>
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

export function EmptyCards() {
  const [layout, setLayout] = useState(sampleWidgets);
  const [gapFill, setGapFill] = useState<DashboardGapFill>('both');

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
        layout={layout}
        onLayoutChange={setLayout}
        options={{
          gapFill,
          float: true,
          rowHeight: 44,
          gap: 12,
          stackBelow: 540,
        }}
      >
        {(widget, bindings) => <EmptyCard {...widget} {...bindings} />}
      </WidgetGrid>
    </div>
  );
}
