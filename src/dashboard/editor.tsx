import { h, type RefObject } from 'preact';
import { useState, useLayoutEffect } from 'preact/hooks';
import { ButtonControl as Button, Input } from '@revolist/ui/native-control';
import { definitions, kinds, type Kind, type Sales } from './data';
import { Icon, type IconName } from './icons';
import { Action } from './toolbar';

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
      class="sales-library gallery-panel"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          dismiss();
        }
      }}
    >
      <header class="gallery-panel-heading">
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
        {matching.map((kind) => (
          <LibraryItem key={kind} kind={kind} report={report} add={add} />
        ))}
        {!matching.length && <p>No matching widgets. Try “revenue”.</p>}
      </div>
    </div>
  );
}

export function Picker({ add }: { add: (kind: Kind) => void }) {
  return (
    <div class="sales-picker">
      {kinds.map((kind) => (
        <Button unstyled key={kind} onClick={() => add(kind)}>
          <Icon
            name={
              ['cost', 'profit', 'budget', 'volume'].includes(kind)
                ? 'trend'
                : (kind as IconName)
            }
          />
          <span>
            {definitions[kind][0]}
            <small>
              {definitions[kind][1]} × {definitions[kind][2]} cells
            </small>
          </span>
          <Icon name="add" />
        </Button>
      ))}
    </div>
  );
}
