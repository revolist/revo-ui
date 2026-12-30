import { h, type RefObject, type ComponentChildren } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import { Button } from '../../controls';
import { Input } from '../../native-control';
import {
  WidgetGrid,
  type WidgetGridChange,
  type WidgetGridOptions,
} from '../view';
import {
  createRegisteredWidget,
  dashboardWidgets,
  type DashboardAdd,
  type DashboardModelWidget,
} from '../model';
import type { DashboardWidget } from '../layout';
import { DashboardCard, newId, widgetTitle, type ApplyCommands } from './card';
import type { InspectorTarget } from './inspector';
import type { DashboardBuilderContext, DashboardBuilderProps } from './types';

const getKey = (widget: DashboardModelWidget) => widget.id;

interface GridProps extends Pick<
  DashboardBuilderProps,
  'registry' | 'widgets' | 'stackBelow'
> {
  context: DashboardBuilderContext;
  layout: readonly DashboardModelWidget[];
  sectionId?: string;
  palette: boolean;
  selected: readonly string[];
  select(id: string): void;
  inspect(target: InspectorTarget): void;
  expand(id: string): void;
  apply: ApplyCommands;
  announce(message: string): void;
  renderNested(
    document: NonNullable<DashboardModelWidget['dashboard']>,
  ): ComponentChildren;
}

function readAdd(item: DashboardModelWidget): DashboardAdd {
  const { id, type, config, dataBinding, sectionId } = item;
  return { action: 'add', id, type, config, dataBinding, sectionId };
}

function addCommand(
  type: string,
  { widgets, sectionId }: GridProps,
): DashboardAdd {
  return {
    action: 'add',
    id: newId(),
    type,
    sectionId,
    dataBinding: widgets[type]?.defaultBinding,
  };
}

type GridOptions = WidgetGridOptions<DashboardModelWidget>;

function paletteOptions(
  props: GridProps,
  source: RefObject<HTMLDivElement>,
): GridOptions['palette'] {
  const {
    palette,
    registry,
    context: { dashboard, mode },
  } = props;
  if (!palette || !source.current || mode !== 'edit') {
    return;
  }
  return {
    element: source.current,
    create(type) {
      if (registry.has(type)) {
        return createRegisteredWidget(registry, addCommand(type, props));
      }
    },
    replace(target, incoming) {
      if (
        target.type !== incoming.type &&
        dashboard.canReplace(target.id, incoming.type, true)
      ) {
        return { ...target, type: incoming.type };
      }
    },
  };
}

function announceLayout(
  { registry, layout, announce }: GridProps,
  event: Parameters<NonNullable<GridOptions['announce']>>[0],
) {
  function name(id?: string) {
    const item = layout.find((widget) => widget.id === id);
    return item && widgetTitle(item, registry);
  }
  const widget = name(event.id) ?? 'Widget';
  if (event.status === 'blocked') {
    const blocker = name(event.blocker);
    announce(
      blocker ? `Blocked by ${blocker}` : `${widget} could not be placed`,
    );
  } else if (event.status === 'cancelled') {
    announce('Placement cancelled');
  } else if (event.box && event.action !== 'replace') {
    const { x, y, width, height } = event.box;
    const bounds =
      event.action === 'resize'
        ? `${width} columns × ${height} rows`
        : `column ${x + 1}, row ${y + 1}`;
    const affected = event.displaced.length;
    announce(
      `${widget}, ${bounds}${affected ? `. ${affected} other widgets moved` : ''}`,
    );
  }
}

function gridOptions(
  props: GridProps,
  source: RefObject<HTMLDivElement>,
): GridOptions {
  const {
    context: { document },
    sectionId,
    stackBelow,
  } = props;
  const { settings, breakpointLayouts } = document;
  const narrow = stackBelow ?? 640;
  const phone = breakpointLayouts?.find(({ id }) => id === 'phone');
  return {
    columns: settings.columns,
    gapFill: settings.gapFill,
    float: settings.float,
    collision: settings.collision,
    compaction: settings.compaction,
    stackBelow: narrow,
    rowHeight: 68,
    breakpoints:
      narrow > 0
        ? [
            {
              id: 'phone',
              maxWidth: narrow,
              mode: 'stack',
              columns: phone?.columns,
              widgets:
                phone &&
                dashboardWidgets(document, { sectionId, breakpoint: phone.id }),
            },
          ]
        : [],
    get palette() {
      return paletteOptions(props, source);
    },
    announce(event) {
      announceLayout(props, event);
    },
  };
}

function acceptLayout(
  props: GridProps,
  layout: readonly DashboardWidget[],
  change: WidgetGridChange<DashboardModelWidget>,
) {
  const { item, action, breakpoint } = change;
  if (action === 'replace') {
    props.inspect({ id: item.id, type: item.type, replacement: true });
    return;
  }
  props.apply([
    {
      action: 'layout',
      layout,
      sectionId: props.sectionId,
      breakpoint,
      columns: props.context.document.breakpointLayouts?.find(
        ({ id }) => id === breakpoint,
      )?.columns,
      add: action === 'add' ? readAdd(item) : undefined,
      removeId: action === 'remove' ? item.id : undefined,
    },
  ]);
}

function Palette({
  prefs,
  source,
}: {
  prefs: GridProps;
  source: RefObject<HTMLDivElement>;
}) {
  const { registry, apply } = prefs;
  const [query, setQuery] = useState('');
  const key = query.trim().toLocaleLowerCase();
  const matches = registry
    .list()
    .filter(({ title, category }) =>
      `${title} ${category ?? ''}`.toLocaleLowerCase().includes(key),
    );
  return (
    <aside class="rv-dashboard-builder-palette" aria-label="Widget library">
      <h3>Widget library</h3>
      <Input
        type="search"
        aria-label="Search widgets"
        placeholder="Search widgets"
        value={query}
        onInput={(event) => setQuery(event.currentTarget.value)}
      />
      <div ref={source} class="rv-dashboard-builder-palette-items">
        {matches.map(({ type, title, category }) => (
          <Button
            key={type}
            data-rv-add={type}
            aria-label={`Add ${title}`}
            onClick={() => apply([addCommand(type, prefs)])}
          >
            {title}
            {category && <small>{category}</small>}
          </Button>
        ))}
        {!matches.length && <span role="status">No widgets match.</span>}
      </div>
    </aside>
  );
}

export function BuilderGrid(props: GridProps) {
  const { context, layout, sectionId, palette, selected } = props;
  const source = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => gridOptions(props, source),
    [
      context.document,
      context.dashboard,
      context.mode,
      props.registry,
      props.widgets,
      props.stackBelow,
      props.announce,
      layout,
      palette,
      sectionId,
    ],
  );
  return (
    <div class="rv-dashboard-builder-canvas">
      {palette && context.mode === 'edit' && (
        <Palette prefs={props} source={source} />
      )}
      <WidgetGrid
        className="rv-dashboard-builder-grid"
        layout={layout}
        options={options}
        getKey={getKey}
        onLayoutChange={(next, change) => acceptLayout(props, next, change)}
      >
        {(widget, bindings) => (
          <DashboardCard
            {...props}
            widget={widget}
            bindings={bindings}
            selected={selected.includes(widget.id)}
          />
        )}
      </WidgetGrid>
    </div>
  );
}
