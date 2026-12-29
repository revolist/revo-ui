import { h } from 'preact';
import { useRef } from 'preact/hooks';
import {
  Badge,
  BarChart,
  TimelineTrack,
  ActivityTimeline,
  HtmlEditor,
  LineChart,
  Panel,
  PdfViewerToolbar,
  TimeGrid,
  WidgetGrid,
} from '@revolist/ui/preact';
import { PdfViewerController } from '@revolist/ui/pdf-viewer';
const skip = () => {};
export const trend = [3, 6, 5, 8, 7, 10].map((value, index) => ({
  key: String(index),
  value,
  tooltip: { title: 'Sales' },
}));
function Schedule() {
  const ref = useRef<HTMLDivElement>(null);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((short, index) => ({
    short,
    long: short,
    weekday: index + 1,
  }));
  const cells = new Set(
    days.flatMap(({ weekday }) =>
      Array.from(
        { length: weekday === 5 ? 5 : 9 },
        (_, i) => weekday + ':' + (i + 8),
      ),
    ),
  );
  return (
    <TimeGrid
      days={days}
      cells={cells}
      focused="1:8"
      weekendDays={[]}
      gridLabel="Availability"
      hourLabel={String}
      cellLabel={(day, start) => day.short + start}
      matrixRef={ref}
      onFocus={skip}
      onKeyDown={skip}
      onClick={skip}
      onPointerDown={skip}
      onPointerEnter={skip}
    />
  );
}

function Widgets({ resize = false }: { resize?: boolean }) {
  const layout = [
    { title: 'Orders', x: 0, y: 0, width: resize ? 8 : 6, height: 1 },
    {
      title: 'Sales',
      x: resize ? 8 : 6,
      y: 0,
      width: resize ? 4 : 6,
      height: 1,
    },
    { title: 'Revenue', x: 0, y: 1, width: 12, height: 1 },
  ];
  return (
    <WidgetGrid
      layout={layout}
      getKey={(item) => item.title}
      onLayoutChange={skip}
      options={{ rowHeight: 48, gap: 6, stackBelow: 0 }}
    >
      {(item, bindings) => (
        <div {...bindings.root} class="directory-widget">
          {resize ? (
            <b>{item.width} cols ◢</b>
          ) : (
            <>
              <span>{item.title}</span>
              {item.title === 'Revenue' ? (
                <LineChart
                  data={trend}
                  height={30}
                  ariaLabel="Revenue"
                  showGrid={false}
                />
              ) : (
                <b>{item.title === 'Orders' ? '1,280' : '$48K'}</b>
              )}
            </>
          )}
        </div>
      )}
    </WidgetGrid>
  );
}

// The inert thumbnail needs the toolbar state, not a document worker per card.
function DocumentPreview() {
  const controller = new PdfViewerController({ fileName: 'Report.pdf' });
  return (
    <div class="directory-surface directory-document">
      <PdfViewerToolbar
        controller={controller}
        state={{
          ...controller.snapshot,
          status: 'ready',
          page: 1,
          pageCount: 3,
        }}
        config={{ tools: ['navigation', 'download'] }}
        onOpen={skip}
        onToggleSearch={skip}
      />
      <div class="directory-row">
        <Badge>PDF</Badge>
        <b>Report.pdf</b>
      </div>
      <BarChart
        data={trend}
        height={42}
        ariaLabel="Quarterly sales"
        showGrid={false}
      />
    </div>
  );
}
export const workspacePreviews = {
  'weekly-time-grid': Schedule,
  'pdf-viewer': DocumentPreview,
  history: () => (
    <ActivityTimeline
      label="Versions"
      entries={[
        {
          id: '2',
          avatar: '2',
          header: 'Current version',
          timestamp: 'Today',
          content: 'Budget approved',
        },
        {
          id: '1',
          avatar: '1',
          header: 'Draft',
          timestamp: 'Mon',
          content: 'Initial budget',
        },
      ]}
    />
  ),
  'html-editor': () => (
    <HtmlEditor
      value="<p><strong>Project brief</strong></p><p>Review the <em>new layout</em>.</p>"
      onApply={skip}
      onCancel={skip}
    />
  ),
  'timeline-track': () => (
    <TimelineTrack
      rows={[
        { id: 'one', event: { start: 0, end: 5, label: 'Design' } },
        { id: 'two', event: { start: 4, end: 10, label: 'Build' } },
      ]}
      selected="one"
      range={{ start: 0, end: 10 }}
      onSelect={skip}
      onEventChange={skip}
    />
  ),

  dashboard: () => <Widgets />,
  'resize-and-fill-gaps': () => <Widgets resize />,
  'customize-widget-cards': () => (
    <Panel label="Orders">
      <div class="directory-stack">
        <b>Orders</b>
        <Badge>Live</Badge>
        <BarChart ariaLabel="Orders" height={62} data={trend} />
      </div>
    </Panel>
  ),
};
