import { h, type RefObject } from 'preact';
import { useState, useLayoutEffect } from 'preact/hooks';
import { ButtonControl as Button, Input } from '@revolist/ui/native-control';
import {
  defaultLayout,
  definitions,
  kinds,
  kindOf,
  type Kind,
  type Sales,
} from './data';
import { Icon } from './icons';
import { Action } from './toolbar';
import type { useBoard } from '../dashboard-example';
import type { DashboardWidget } from '@revolist/ui/native';
import { Report } from './reports';
import { LayoutFiles } from './layouts';

function ResizeHandles({ name }: { name: string }) {
  return (
    <>
      {['w', 'nw', 'n', 'ne', 'e', 's', 'sw'].map((edge) => (
        <span
          key={edge}
          tabIndex={-1}
          aria-hidden="true"
          data-rv-resize={edge}
          class="sales-edge"
        />
      ))}
      <Button
        unstyled
        data-rv-resize="se"
        aria-label={'Resize ' + name}
        title="Drag or use arrow keys"
      >
        <Icon name="resize" />
      </Button>
    </>
  );
}

export function EditorBar({ board }: { board: ReturnType<typeof useBoard> }) {
  const reset = () => board.change(defaultLayout(), 'Default layout restored');
  const { floating, setFloating, compact } = board;
  return (
    <div class="sales-hint">
      <span>
        Drag a title to move or an edge to resize. Use arrow keys on a handle.
      </span>
      <div>
        <Button
          unstyled
          aria-pressed={!floating}
          onClick={() => setFloating(!floating)}
        >
          <i />
          Auto-pack
        </Button>
        <Button unstyled onClick={compact}>
          <Icon name="compact" />
          Compact
        </Button>
        <LayoutFiles board={board} />
        <Button unstyled onClick={reset}>
          <Icon name="reset" />
          Reset layout
        </Button>
      </div>
    </div>
  );
}

function Thumbnail({ kind, report }: { kind: Kind; report: Sales }) {
  if (kind === 'channels') {
    return <i class="sales-mini-ring" />;
  }
  if (kind === 'products') {
    return <Icon name="products" />;
  }
  if (kind === 'regions') {
    return <Icon name="regions" />;
  }
  const values = report.rows.map((r) =>
    kind === 'volume' ? r.orders : r[kind === 'trend' ? 'revenue' : kind],
  );
  const max = Math.max(...values);
  if (kind === 'volume' || kind === 'trend') {
    return (
      <span class="sales-mini-bars">
        {values.map((n, i) => (
          <i key={i} style={{ height: (n / max) * 100 + '%' }} />
        ))}
      </span>
    );
  }
  const min = Math.min(...values);
  const points = values
    .map((n, i) =>
      [
        (i * 48) / (values.length - 1),
        23 - ((n - min) * 18) / (max - min || 1),
      ].join(','),
    )
    .join(' ');
  return (
    <svg viewBox="0 0 48 28" aria-hidden="true">
      <polygon
        points={'0,28 ' + points + ' 48,28'}
        fill="currentColor"
        opacity=".14"
      />
      <polyline
        points={points}
        stroke="currentColor"
        fill="none"
        stroke-width="2"
        stroke-linejoin="round"
      />
    </svg>
  );
}

interface LibraryProps {
  panel: RefObject<HTMLDivElement>;
  add: (kind: Kind) => void;
  close: () => void;
  report: Sales;
}
function LibraryItem({
  kind,
  report,
  add,
}: Pick<LibraryProps, 'add' | 'report'> & { kind: Kind }) {
  const [name, width, height] = definitions[kind];
  return (
    <Button
      unstyled
      data-rv-add={kind}
      aria-label={name}
      onClick={() => add(kind)}
    >
      <span class="sales-mini" aria-hidden="true">
        <Thumbnail kind={kind} report={report} />
      </span>
      <span>
        {name}
        <small>
          {width} × {height}
        </small>
      </span>
      <Icon name="add" />
    </Button>
  );
}
export function WidgetLibrary({ panel, add, close, report }: LibraryProps) {
  const [query, setQuery] = useState('');
  const matching = kinds.filter((k) =>
    definitions[k][0].toLowerCase().includes(query.trim().toLowerCase()),
  );
  useLayoutEffect(() => {
    panel.current?.querySelector('input')?.focus({ preventScroll: true });
  }, []);
  const dismiss = () => {
    const frame = panel.current?.closest('.sales-frame');
    close();
    requestAnimationFrame(() =>
      frame
        ?.querySelector<HTMLElement>('.sales-actions [aria-label="Add widget"]')
        ?.focus(),
    );
  };
  return (
    <div
      ref={panel}
      role="dialog"
      aria-label="Widget library"
      class="sales-library"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          dismiss();
        }
      }}
    >
      <header>
        <strong>Widget library</strong>
        <Action name="remove" label="Close library" run={dismiss} />
      </header>
      <p>Drag onto the grid or click to add.</p>
      <label>
        <Icon name="search" />
        <Input
          type="search"
          value={query}
          aria-label="Find a widget"
          placeholder="Find a widget"
          onInput={(e) => setQuery(e.currentTarget.value)}
        />
      </label>
      <div class="sales-options">
        {matching.map((kind) => {
          return (
            <LibraryItem key={kind} kind={kind} report={report} add={add} />
          );
        })}
        {!matching.length && <p>No matching widgets. Try “revenue”.</p>}
      </div>
    </div>
  );
}

function WidgetHeader({
  widget,
  editing,
  remove,
  lock,
  expand,
}: {
  widget: DashboardWidget;
  editing: boolean;
  remove: () => void;
  lock: () => void;
  expand: () => void;
}) {
  const kind = kindOf(widget);
  const name = definitions[kind][0];
  return (
    <header>
      {editing && !widget.locked ? (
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
        <div class="sales-widget-tools">
          <Action
            name={widget.locked ? 'locked' : 'unlock'}
            label={(widget.locked ? 'Unlock ' : 'Lock ') + name}
            run={lock}
          />
          {!widget.locked && (
            <Action name="remove" label={'Remove ' + name} run={remove} />
          )}
        </div>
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

export function WidgetGrid({
  board,
  editing,
  report,
  open,
}: {
  board: ReturnType<typeof useBoard>;
  editing: boolean;
  report: Sales;
  open: (kind: Kind | 'add') => void;
}) {
  const { grid, remove, widgets } = board;
  return (
    <>
      <div ref={grid} class="sales-grid">
        {widgets.map((w) => {
          const kind = kindOf(w);
          return (
            <article
              key={w.id}
              data-rv-widget={w.id}
              data-kind={kind}
              data-locked={!!w.locked}
              aria-label={definitions[kind][0]}
            >
              <WidgetHeader
                widget={w}
                editing={editing}
                lock={() => board.lock(w)}
                remove={() => remove(w)}
                expand={() => open(kind)}
              />
              <Report kind={kind} report={report} />
              {editing && !w.locked && (
                <ResizeHandles name={definitions[kind][0]} />
              )}
            </article>
          );
        })}
      </div>
      {!widgets.length && <EmptyDashboard add={() => open('add')} />}
    </>
  );
}
