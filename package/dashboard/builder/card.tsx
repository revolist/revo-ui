import { Fragment, h, type ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Button } from '../../controls';
import { Input, Summary } from '../../native-control';
import type { WidgetGridBindings } from '../bindings';
import { resizeHandleAllowed } from '../handles';
import type { DashboardCommand, DashboardModelWidget } from '../model';
import type { InspectorTarget } from './inspector';
import type { DashboardBuilderContext, DashboardBuilderProps } from './types';

export type ApplyCommands = (commands: readonly DashboardCommand[]) => boolean;
export const newId = () => globalThis.crypto.randomUUID();

interface CardProps extends Pick<
  DashboardBuilderProps,
  'registry' | 'widgets'
> {
  widget: DashboardModelWidget;
  bindings: WidgetGridBindings;
  context: DashboardBuilderContext;
  selected: boolean;
  palette: boolean;
  select(id: string): void;
  inspect(target: InspectorTarget): void;
  expand(id: string): void;
  apply: ApplyCommands;
  renderNested(
    document: NonNullable<DashboardModelWidget['dashboard']>,
  ): ComponentChildren;
}

export function widgetTitle(
  widget: DashboardModelWidget,
  registry: DashboardBuilderProps['registry'],
) {
  const title = widget.config.title;
  return (
    (typeof title === 'string' && title.trim()) ||
    registry.get(widget.type)?.title ||
    widget.type
  );
}

interface CardAction {
  label: string;
  run(): void;
  disabled?: boolean;
  danger?: boolean;
}

function sectionActions(
  { widget, context }: CardProps,
  command: (next: DashboardCommand) => void,
): CardAction[] {
  const sections = context.document.sections;
  if (!sections?.length) {
    return [];
  }
  return [...sections, { id: undefined, title: 'Overview' }]
    .filter((section) => section.id !== widget.sectionId)
    .map((section) => ({
      label: 'Move to ' + section.title,
      disabled: widget.locked || widget.noMove,
      run: () =>
        command({
          action: 'sendToSection',
          id: widget.id,
          sectionId: section.id,
        }),
    }));
}

function nestedAction(
  { widget, apply, expand }: CardProps,
  close: () => void,
): CardAction {
  const { id } = widget;
  if (widget.dashboard) {
    return {
      label: 'Remove nested dashboard',
      run() {
        apply([{ action: 'nested', id }]);
        close();
      },
    };
  }
  return {
    label: 'Create nested dashboard',
    run() {
      const dashboard = {
        schemaVersion: 1,
        id: newId(),
        revision: 0,
        settings: {},
        widgets: [],
      } as const;
      if (apply([{ action: 'nested', id, dashboard }])) {
        close();
        expand(id);
      }
    },
  };
}

function cardActions(props: CardProps, close: () => void): CardAction[] {
  const { widget, registry, inspect, expand, apply } = props;
  const { id, locked, type } = widget;
  const capabilities = registry.get(type)?.capabilities;
  function command(next: DashboardCommand) {
    apply([next]);
    close();
  }
  function editor(replacement: boolean) {
    inspect({ id, type, replacement });
    close();
  }
  return [
    { label: 'Configure', run: () => editor(false) },
    {
      label: 'Replace widget',
      disabled: locked || !!widget.dashboard || capabilities?.replace === false,
      run: () => editor(true),
    },
    {
      label: 'Duplicate',
      disabled: capabilities?.duplicate === false,
      run: () => command({ action: 'duplicate', id, newId: newId() }),
    },
    {
      label: 'Expand',
      run() {
        close();
        expand(id);
      },
    },
    {
      label: locked ? 'Unlock' : 'Lock',
      run: () => command({ action: 'lock', id, locked: !locked }),
    },
    {
      label: 'Reset settings',
      run: () => command({ action: 'resetWidget', id }),
    },
    nestedAction(props, close),
    ...sectionActions(props, command),
    {
      label: 'Remove',
      disabled: locked,
      danger: true,
      run: () => command({ action: 'remove', id }),
    },
  ];
}

function CardActions(props: CardProps) {
  const [open, setOpen] = useState(false);
  const title = widgetTitle(props.widget, props.registry);
  const actions = cardActions(props, () => setOpen(false));
  return (
    <details
      class="rv-dashboard-builder-menu"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <Summary
        title={`Actions for ${title}`}
        data-rv-card-actions=""
        aria-label={`Actions for ${title}`}
      >
        ⋯
      </Summary>
      <div class="rv-dashboard-builder-actions">
        {actions.map(({ label, run, disabled, danger }) => (
          <Button
            size="compact"
            key={label}
            onClick={run}
            disabled={disabled}
            variant={danger ? 'danger-outline' : 'default'}
          >
            {label}
          </Button>
        ))}
      </div>
    </details>
  );
}

function CardHeader(props: CardProps) {
  const { widget, bindings, context, registry, selected, select, expand } =
    props;
  const { id, locked, noMove } = widget;
  const editing = context.mode === 'edit';
  const title = widgetTitle(widget, registry);
  return (
    <header class="rv-dashboard-builder-card-header">
      {editing && (
        <Input
          type="checkbox"
          checked={selected}
          onChange={() => select(id)}
          aria-label={`Select ${title}`}
        />
      )}
      {editing && !locked && !noMove ? (
        <Button
          size="compact"
          variant="ghost"
          {...bindings.move}
          aria-label={`Move ${title}`}
          title={`Move ${title}`}
        >
          <span class="rv-dashboard-builder-grip" aria-hidden="true" />
          {title}
        </Button>
      ) : (
        <strong>{title}</strong>
      )}
      {editing && <CardActions {...props} />}
      {context.mode === 'view' && (
        <Button
          size="compact"
          variant="ghost"
          onClick={() => expand(id)}
          aria-label={`Expand ${title}`}
        >
          ↗
        </Button>
      )}
    </header>
  );
}

function resizeEdge(props: CardProps, resizable: boolean) {
  if (!resizable) {
    return;
  }
  const { widget, context, bindings } = props;
  const handles = widget.resizeHandles ?? [bindings.resize['data-rv-resize']];
  const gapFill = context.document.settings.gapFill;
  return handles.find((edge) => resizeHandleAllowed(widget, edge, gapFill));
}

function CardHandles(props: CardProps) {
  const { widget, registry, palette, inspect } = props;
  const { id, type, locked, noResize } = widget;
  if (props.context.mode !== 'edit' || locked) {
    return null;
  }
  const title = widgetTitle(widget, registry);
  const capabilities = registry.get(type)?.capabilities;
  const edge = resizeEdge(props, !noResize && capabilities?.resize !== false);
  return (
    <>
      {edge && (
        <Button
          className="rv-dashboard-builder-resize"
          size="compact"
          variant="ghost"
          data-rv-resize={edge}
          aria-label={`Resize ${title}`}
          title={`Resize ${title}`}
        >
          <span class="rv-dashboard-builder-corner" aria-hidden="true" />
        </Button>
      )}
      {palette && !widget.dashboard && capabilities?.replace !== false && (
        <Button
          className="rv-dashboard-builder-replace"
          data-rv-replace=""
          onClick={() => inspect({ id, type, replacement: true })}
          aria-label={`Replace ${title}`}
        >
          Drop to replace
        </Button>
      )}
    </>
  );
}

export function DashboardCard(props: CardProps) {
  const { widget, bindings, context, registry, widgets, selected } = props;
  const title = widgetTitle(widget, registry);
  const capabilities = registry.get(widget.type)?.capabilities;
  return (
    <article
      {...bindings.root}
      data-rv-card
      data-rv-dashboard-card=""
      data-selected={selected}
      data-rv-export={capabilities?.export === false ? 'false' : undefined}
      aria-label={title}
      class="rv-dashboard-builder-card"
    >
      <CardHeader {...props} />
      <div class="rv-dashboard-builder-content" data-rv-content>
        {widget.dashboard
          ? props.renderNested(widget.dashboard)
          : (widgets[widget.type]?.render({
              widget,
              document: context.document,
              preview: false,
            }) ?? <p>Widget unavailable</p>)}
      </div>
      <CardHandles {...props} />
    </article>
  );
}
