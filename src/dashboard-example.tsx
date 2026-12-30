import { h, type RefObject } from 'preact';
import { useState, useRef, useLayoutEffect } from 'preact/hooks';
import { useHistory } from './dashboard/board';
import { useBoard } from './dashboard/workspace';
import { useWidgetMotion } from './dashboard/motion';

import { Dialog, WidgetGrid } from '@revolist/ui/preact';
import type { DashboardWidget } from '@revolist/ui/native';
import { Example } from './catalog';
import { componentHref } from './routing';
import { WidgetGridToolbar } from './dashboard/toolbar';
import {
  sampleLayout,
  definitions,
  kindOf,
  periods,
  sales,
  type Kind,
} from './dashboard/data';
import { Report } from './dashboard/reports';
import { Icon } from './dashboard/icons';
import './dashboard/font.css';
import './dashboard/dashboard.css';
import './dashboard/reports.css';
import './dashboard/editor.css';
import { Picker, WidgetLibrary } from './dashboard/editor';
import { LayoutFiles } from './dashboard/layouts';
import { WidgetFrame } from './dashboard/widgets';
import { EmptyCards } from './dashboard/empty-cards-example';
import emptyCardsSource from './dashboard/empty-cards-example.tsx?raw';
import { CardCustomization } from './dashboard/card-customization-example';
import { FinancialDashboardExample } from './dashboard/builder/financial-dashboard';
import cardCustomizationSource from './dashboard/card-customization-example.tsx?raw';
import {
  cardCustomizationUsage,
  emptyCardsUsage,
  widgetGridUsage,
} from './dashboard/usage-snippets';

function ReportDialog({
  period,
  picker,
  widget,
  report,
  close,
  board,
}: {
  period: string;
  picker: boolean;
  widget?: DashboardWidget;
  report: ReturnType<typeof sales>;
  close: () => void;
  board: ReturnType<typeof useBoard>;
}) {
  const kind = widget && kindOf(widget);
  return (
    <Dialog
      open={picker || !!widget}
      title={kind ? definitions[kind][0] + ' · ' + period : 'Add widget'}
      closeLabel="Close"
      onClose={close}
      preset={{ className: 'sales-dialog' }}
    >
      {picker ? (
        <Picker
          add={(kind) => {
            close();
            board.add(kind);
          }}
        />
      ) : (
        kind && (
          <div class="sales-expanded">
            <Report kind={kind} report={report} />
          </div>
        )
      )}
    </Dialog>
  );
}
function useWideEditor() {
  const frame = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWide(entry.contentRect.width >= 1030),
    );
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  return { frame, wide };
}

function useWorkspace(sample: readonly DashboardWidget[]) {
  const [dialog, setDialog] = useState<string>();
  const motion = useWidgetMotion();
  const history = useHistory(sample, motion.capture);
  const { frame, wide } = useWideEditor();
  const library = wide && dialog === 'add';
  const board = useBoard(history, library, motion);
  const close = () => setDialog(undefined);
  const toolbar = {
    library,
    togglePicker: () => setDialog(library ? undefined : 'add'),
    undo: history.undo,
    redo: history.redo,
    undoCount: history.undoCount,
    redoCount: history.redoCount,
  };
  return {
    frame,
    board,
    dialog,
    setDialog,
    close,
    toolbar,
    message: history.message,
  };
}

const sampleWidgets = sampleLayout();
const widgetKey = (widget: DashboardWidget) => widget.id;

function ReportGrid({
  board,
  library,
  report,
  open,
  close,
}: {
  board: ReturnType<typeof useBoard>;
  library: boolean;
  report: ReturnType<typeof sales>;
  open: (id: string) => void;
  close: () => void;
}) {
  return (
    <div class="sales-canvas" data-library={library}>
      <WidgetGrid
        hostRef={board.grid}
        className="sales-grid"
        layout={board.widgets}
        getKey={widgetKey}
        options={board.options}
        onLayoutChange={board.onLayoutChange}
      >
        {(widget, bindings) => {
          const kind = kindOf(widget);
          return (
            <WidgetFrame
              bindings={bindings}
              name={definitions[kind][0]}
              widget={widget}
              toggle={board.toggle}
              remove={() => board.remove(widget)}
              expand={() => open(widget.id)}
            >
              <Report kind={kind} report={report} />
            </WidgetFrame>
          );
        }}
      </WidgetGrid>
      {library && (
        <WidgetLibrary
          panel={board.palette}
          add={board.add}
          close={close}
          report={report}
        />
      )}
      <div ref={board.trash} aria-hidden="true" class="sales-trash">
        <Icon name="trash" />
        Drop to remove
      </div>
    </div>
  );
}

function ReportGridDemo({
  standalone = false,
  sample,
}: {
  standalone?: boolean;
  sample: readonly DashboardWidget[];
}) {
  const { frame, board, dialog, setDialog, close, toolbar, message } =
    useWorkspace(sample);
  const { library } = toolbar;
  const period = periods[0];
  const report = sales(period);
  return (
    <section
      class={'sales-board' + (standalone ? ' is-workspace' : '')}
      aria-label="Widget grid"
    >
      <div class="sales-frame" ref={frame}>
        <WidgetGridToolbar
          board={board}
          actions={toolbar}
          layouts={<LayoutFiles board={board} />}
        />
        <span class="sales-live" role="status">
          {message}
        </span>
        <ReportGrid
          board={board}
          library={library}
          report={report}
          open={setDialog}
          close={close}
        />
      </div>
      <ReportDialog
        period={period}
        picker={!library && dialog === 'add'}
        widget={board.widgets.find((widget) => widget.id === dialog)}
        report={report}
        close={close}
        board={board}
      />
    </section>
  );
}

export function WidgetGridDemo({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  return <ReportGridDemo standalone={standalone} sample={sampleWidgets} />;
}

function FinancialDashboardLink() {
  return (
    <p>
      Try the{' '}
      <a href={componentHref('financial-reporting-dashboard')}>
        financial reporting dashboard
      </a>{' '}
      to configure and replace reports.
    </p>
  );
}

export function WidgetGridExample() {
  return (
    <>
      <Example title="Widget grid" wide usage={widgetGridUsage}>
        <FinancialDashboardLink />
        <ReportGridDemo sample={sampleWidgets} />
      </Example>
      <Example
        title="Resize and fill gaps"
        wide
        usage={emptyCardsUsage}
        fullSource={{
          file: 'empty-cards-example.tsx',
          source: emptyCardsSource,
        }}
      >
        <p class="widget-example-notes">
          Drag a card by its name or use its lower corner to set the size. Arrow
          keys work on either handle. <strong>Fill gaps</strong> starts on{' '}
          <strong>Both</strong> in wider layouts. Choose <strong>Off</strong> to
          see open tracks and resize from the edges. Click a saved width or
          height to make that dimension automatic.
        </p>
        <EmptyCards />
      </Example>
      <Example
        title="Customize widget cards"
        wide
        usage={cardCustomizationUsage}
        fullSource={{
          file: 'card-customization-example.tsx',
          source: cardCustomizationSource,
        }}
      >
        <ul class="widget-example-notes">
          <li>
            <strong>Revenue</strong> uses the shared Panel with move and resize
            controls.
          </li>
          <li>
            <strong>Invoice queue</strong> supplies its own header and filter.
            Its Move button is separate from the filter, and{' '}
            <code>noResize</code> keeps the card the same size.
          </li>
          <li>
            <strong>Storage usage</strong> renders its own card shell around a
            donut chart. The same grid bindings still power Move and Resize.
          </li>
        </ul>
        <CardCustomization />
      </Example>
      <Example title="Financial reporting dashboard" wide>
        <FinancialDashboardExample />
      </Example>
    </>
  );
}
