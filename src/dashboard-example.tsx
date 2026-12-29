import { h, type RefObject } from 'preact';
import { useState, useRef, useLayoutEffect } from 'preact/hooks';
import { useHistory } from './dashboard/board';

import { Dialog } from '@revolist/ui/preact';
import {
  addDashboardWidget,
  attachDashboardLayout,
  arrangeDashboard,
  type DashboardWidget,
} from '@revolist/ui/native';
import { Example } from './catalog';
import { Picker, Toolbar } from './dashboard/toolbar';
import {
  createWidget,
  kinds,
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
import { WidgetLibrary, WidgetGrid, EditorBar } from './dashboard/editor';

function restoreFocus(host: HTMLElement, id: string) {
  const widget = Array.from(host.children).find(
    (el) => el.getAttribute('data-rv-widget') === id,
  );
  if (widget && !widget.contains(document.activeElement)) {
    widget.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }
  widget?.scrollIntoView({ block: 'nearest' });
}
function instance(kind: Kind) {
  const id = kind + ':' + crypto.getRandomValues(new Uint32Array(2)).join('-');
  return createWidget(kind, id);
}
type Panel = RefObject<HTMLDivElement>;
function useLayoutBinding(
  { widgets, change }: ReturnType<typeof useHistory>,
  { grid, palette, trash }: { grid: Panel; palette: Panel; trash: Panel },
  {
    editing,
    library,
    floating,
  }: { editing: boolean; library: boolean; floating: boolean },
) {
  const focus = useRef<string>();
  useLayoutEffect(() => {
    const host = grid.current!;
    const release = attachDashboardLayout(host, {
      widgets,
      float: floating,
      palette:
        library && palette.current
          ? {
              element: palette.current,
              create: (key) =>
                kinds.includes(key as Kind) ? instance(key as Kind) : undefined,
            }
          : undefined,
      removeTarget: trash.current ?? undefined,
      rowHeight: 62,
      gap: 16,
      stackBelow: 720,
      onChange(next, id, action) {
        if (action === 'remove') {
          const removed = widgets.find((w) => w.id === id)!;
          focus.current = next[0]?.id;
          change(
            floating ? next : arrangeDashboard(next),
            definitions[kindOf(removed)][0] + ' removed',
          );
          return;
        }
        const w = next.find((item) => item.id === id)!;
        focus.current = id;
        const position =
          action !== 'resize'
            ? `column ${w.x + 1}, row ${w.y + 1}`
            : `${w.width} columns by ${w.height} rows`;
        change(next, definitions[kindOf(w)][0] + ', ' + position);
      },
    });
    if (focus.current) {
      restoreFocus(host, focus.current);
      focus.current = undefined;
    }
    return release;
  }, [widgets, editing, floating, library]);
  return focus;
}
export function useBoard(
  history: ReturnType<typeof useHistory>,
  editing: boolean,
  library: boolean,
) {
  const grid = useRef<HTMLDivElement>(null);
  const palette = useRef<HTMLDivElement>(null);
  const trash = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState(false);
  const { widgets, change } = history;
  const focus = useLayoutBinding(
    history,
    { grid, palette, trash },
    { editing, library, floating },
  );
  function add(kind: Kind) {
    const entry = instance(kind);
    focus.current = entry.id;
    change(
      addDashboardWidget<DashboardWidget>(widgets, entry),
      definitions[kind][0] + ' added',
    );
  }
  function remove(w: DashboardWidget) {
    const rest = widgets.filter((item) => item !== w);
    const next = floating ? rest : arrangeDashboard(rest);
    focus.current = next[Math.min(widgets.indexOf(w), next.length - 1)]?.id;
    change(next, definitions[kindOf(w)][0] + ' removed');
  }
  function toggle(w: DashboardWidget, key: 'locked' | 'noResize') {
    focus.current = w.id;
    const label = key === 'locked' ? 'Position lock' : 'Fixed size';
    const updated = widgets.map((item) =>
      item === w ? { ...w, [key]: !w[key] } : item,
    );
    change(
      updated,
      definitions[kindOf(w)][0] + ', ' + label + (w[key] ? ' off' : ' on'),
    );
  }
  return {
    grid,
    add,
    remove,
    toggle,
    palette,
    trash,
    floating,
    setFloating,
    widgets,
    change,
  };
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

function useWorkspace() {
  const [editing, setEditing] = useState(false);
  const [period, setPeriod] = useState(periods[0]);
  const [dialog, setDialog] = useState<Kind | 'add'>();
  const history = useHistory();
  const { frame, wide } = useWideEditor();
  const library = wide && editing && dialog === 'add';
  const board = useBoard(history, editing, library);
  function openPicker() {
    if (wide) {
      setEditing(true);
    }
    setDialog('add');
  }
  const done = (value: boolean) => {
    setEditing(value);
    setDialog(undefined);
  };
  const toolbar = {
    editing,
    setEditing: done,
    library,
    period,
    setPeriod,
    openPicker,
    undo: history.undo,
    redo: history.redo,
  };
  return { frame, board, dialog, setDialog, toolbar, message: history.message };
}

export function SalesDashboard({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const { frame, board, dialog, setDialog, toolbar, message } = useWorkspace();
  const { editing, library, period, openPicker } = toolbar;
  const report = sales(period);
  return (
    <div
      class={'sales-board' + (standalone ? ' is-workspace' : '')}
      data-editing={editing}
    >
      <div class="sales-frame" ref={frame}>
        <Toolbar standalone={standalone} {...toolbar} />
        {editing && <EditorBar board={board} />}
        <span class="sales-live" role="status">
          {message}
        </span>
        <div class="sales-canvas" data-library={library}>
          <WidgetGrid
            board={board}
            editing={editing}
            report={report}
            open={(kind) => (kind === 'add' ? openPicker() : setDialog(kind))}
          />
          {library && (
            <WidgetLibrary
              panel={board.palette}
              add={board.add}
              close={() => setDialog(undefined)}
              report={report}
            />
          )}
          {editing && (
            <div ref={board.trash} aria-hidden="true" class="sales-trash">
              <Icon name="trash" />
              Drop to remove
            </div>
          )}
        </div>
      </div>
      <ReportDialog
        period={period}
        dialog={library ? undefined : dialog}
        report={report}
        close={() => setDialog(undefined)}
        add={(kind) => {
          toolbar.setEditing(true);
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
