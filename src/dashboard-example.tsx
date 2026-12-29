import { h } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ButtonControl as Button } from '@revolist/ui/native-control';
import { Dialog } from '@revolist/ui/preact';
import {
  addDashboardWidget,
  attachDashboardLayout,
  compactDashboard,
  isDashboardLayout,
  type DashboardWidget,
} from '@revolist/ui/native';
import { Example } from './catalog';
import { Action, Picker, Toolbar } from './dashboard/toolbar';
import {
  createWidget,
  defaultLayout,
  definitions,
  kindOf,
  kinds,
  periods,
  sales,
  type Kind,
} from './dashboard/data';
import { Report } from './dashboard/reports';
import { Icon } from './dashboard/icons';
import './dashboard/font.css';
import './dashboard/dashboard.css';
import './dashboard/reports.css';

const storage = 'revo-ui:sales-layout:1';
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage) ?? 'null');
    if (
      isDashboardLayout(saved) &&
      saved.every((w) => kinds.includes(kindOf(w)))
    ) {
      return saved;
    }
  } catch {
    /* Storage is optional in embedded previews. */
  }
  return defaultLayout();
}

function useHistory() {
  const [widgets, setWidgets] = useState(load);
  const [past, setPast] = useState<DashboardWidget[][]>([]);
  const [future, setFuture] = useState<DashboardWidget[][]>([]);
  const [message, setMessage] = useState('');
  function save(next: DashboardWidget[], text: string) {
    setWidgets(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      text += ' Storage unavailable. Changes last until reload.';
    }
    setMessage(text);
  }
  function change(next: DashboardWidget[], message: string) {
    setPast([...past.slice(-39), widgets]);
    setFuture([]);
    save(next, message);
  }
  function undo() {
    if (!past.length) {
      return;
    }
    setPast(past.slice(0, -1));
    setFuture([...future, widgets]);
    save(past.at(-1)!, 'Layout change undone');
  }
  function redo() {
    if (!future.length) {
      return;
    }
    setFuture(future.slice(0, -1));
    setPast([...past, widgets]);
    save(future.at(-1)!, 'Layout change restored');
  }
  return {
    widgets,
    change,
    message,
    undo: past.length ? undo : undefined,
    redo: future.length ? redo : undefined,
  };
}

function useBoard(history: ReturnType<typeof useHistory>, editing: boolean) {
  const grid = useRef<HTMLDivElement>(null);
  const { widgets, change } = history;
  const focus = useRef<string>();
  useLayoutEffect(() => {
    const host = grid.current!;
    const release = attachDashboardLayout(host, {
      widgets,
      rowHeight: 65,
      gap: 16,
      stackBelow: 720,
      onChange(next, id, action) {
        const w = next.find((item) => item.id === id)!;
        focus.current = id;
        const position =
          action === 'move'
            ? `column ${w.x + 1}, row ${w.y + 1}`
            : `${w.width} columns by ${w.height} rows`;
        change(next, definitions[kindOf(w)][0] + ', ' + position);
      },
    });
    if (focus.current) {
      const widget = Array.from(host.children).find(
        (el) => el.getAttribute('data-rv-widget') === focus.current,
      );
      const selector = editing ? '[data-rv-move]' : 'button';
      if (widget && !widget.contains(document.activeElement)) {
        widget
          .querySelector<HTMLElement>(selector)
          ?.focus({ preventScroll: true });
      }
      widget?.scrollIntoView({ block: 'nearest' });
      focus.current = undefined;
    }
    return release;
  }, [widgets, editing]);
  function add(kind: Kind) {
    const id =
      kind + ':' + crypto.getRandomValues(new Uint32Array(2)).join('-');
    focus.current = id;
    change(
      addDashboardWidget<DashboardWidget>(widgets, createWidget(kind, id)),
      definitions[kind][0] + ' added',
    );
  }
  function remove(w: DashboardWidget) {
    const next = compactDashboard(widgets.filter((item) => item !== w));
    focus.current = next[Math.min(widgets.indexOf(w), next.length - 1)]?.id;
    change(next, definitions[kindOf(w)][0] + ' removed');
  }
  return { grid, add, remove };
}

function WidgetHeader({
  widget,
  editing,
  remove,
  expand,
}: {
  widget: DashboardWidget;
  editing: boolean;
  remove: () => void;
  expand: () => void;
}) {
  const kind = kindOf(widget);
  const name = definitions[kind][0];
  return (
    <header>
      {editing ? (
        <Button
          unstyled
          data-rv-move=""
          aria-label={'Move ' + name}
          title="Drag or use arrow keys"
        >
          <Icon name="drag" />
          {name}
        </Button>
      ) : (
        <span>{name}</span>
      )}
      {editing ? (
        <Action name="remove" label={'Remove ' + name} run={remove} />
      ) : (
        <Action name="focus" label={'Expand ' + name} run={expand} />
      )}
    </header>
  );
}

function EmptyDashboard({ add }: { add: () => void }) {
  return (
    <div class="sales-empty">
      Your dashboard is empty.
      <Action name="add" label="Choose a widget" text run={add} />
    </div>
  );
}

function WidgetGrid({
  board,
  widgets,
  editing,
  report,
  open,
}: {
  board: ReturnType<typeof useBoard>;
  widgets: DashboardWidget[];
  editing: boolean;
  report: ReturnType<typeof sales>;
  open: (kind: Kind | 'add') => void;
}) {
  const { grid, remove } = board;
  return (
    <>
      <div ref={grid}>
        {widgets.map((w) => {
          const kind = kindOf(w);
          return (
            <article
              key={w.id}
              data-rv-widget={w.id}
              data-kind={kind}
              aria-label={definitions[kind][0]}
            >
              <WidgetHeader
                widget={w}
                editing={editing}
                remove={() => remove(w)}
                expand={() => open(kind)}
              />
              <Report kind={kind} report={report} />
              {editing && (
                <Button
                  unstyled
                  data-rv-resize=""
                  aria-label={'Resize ' + definitions[kind][0]}
                  title="Drag or use arrow keys"
                >
                  <Icon name="resize" />
                </Button>
              )}
            </article>
          );
        })}
      </div>
      {!widgets.length && <EmptyDashboard add={() => open('add')} />}
    </>
  );
}
function ReportDialog({
  period,
  dialog,
  report,
  close,
  add,
}: {
  period: string;
  dialog?: Kind | 'add';
  report: ReturnType<typeof sales>;
  close: () => void;
  add: (kind: Kind) => void;
}) {
  return (
    <Dialog
      open={!!dialog}
      title={
        dialog && dialog !== 'add'
          ? definitions[dialog][0] + ' · ' + period
          : 'Add widget'
      }
      closeLabel="Close"
      onClose={close}
      preset={{ className: 'sales-dialog' }}
    >
      {dialog === 'add' ? (
        <Picker
          add={(kind) => {
            close();
            add(kind);
          }}
        />
      ) : (
        dialog && (
          <div class="sales-expanded">
            <Report kind={dialog} report={report} />
          </div>
        )
      )}
    </Dialog>
  );
}
function EditHint({ reset }: { reset: () => void }) {
  return (
    <div class="sales-hint">
      <span>
        Drag a title to move. Resize from the corner. Use arrow keys on either
        handle or Esc to cancel a drag.
      </span>
      <Button unstyled onClick={reset}>
        Reset layout
      </Button>
    </div>
  );
}

export function SalesDashboard({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [period, setPeriod] = useState(periods[0]);
  const [dialog, setDialog] = useState<Kind | 'add'>();
  const history = useHistory();
  const { widgets, change, undo, redo, message } = history;
  const board = useBoard(history, editing);
  const report = sales(period);
  return (
    <div
      class={'sales-board' + (standalone ? ' is-workspace' : '')}
      data-editing={editing}
    >
      <div class="sales-frame">
        <Toolbar
          standalone={standalone}
          editing={editing}
          setEditing={setEditing}
          period={period}
          setPeriod={setPeriod}
          undo={undo}
          redo={redo}
          openPicker={() => setDialog('add')}
        />
        {editing && (
          <EditHint
            reset={() => change(defaultLayout(), 'Default layout restored')}
          />
        )}
        <span class="sales-live" role="status">
          {message}
        </span>
        <WidgetGrid
          board={board}
          widgets={widgets}
          editing={editing}
          report={report}
          open={setDialog}
        />
      </div>
      <ReportDialog
        {...{ period, dialog, report }}
        close={() => setDialog(undefined)}
        add={(kind) => {
          setEditing(true);
          board.add(kind);
        }}
      />
    </div>
  );
}

export function DashboardExample() {
  return (
    <Example title="Report widgets" wide>
      <SalesDashboard />
    </Example>
  );
}
