import { h } from 'preact';
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
import { Button, ToolbarGroup } from '../../controls';
import { Dialog } from '../../pickers';
import { WidgetGrid } from '../view';
import {
  createDashboard,
  sameDashboardContents,
  type DashboardModelWidget,
} from '../model';
import { sectionTabId, useBuilder } from './state';
import { widgetTitle, type ApplyCommands } from './card';
import { BuilderGrid } from './grid';
import { Inspector } from './inspector';
import { BuilderToolbar, DashboardFilters, DashboardSections } from './toolbar';
import type { DashboardBuilderProps } from './types';
export type {
  DashboardBuilderChoice,
  DashboardBuilderContext,
  DashboardBuilderField,
  DashboardBuilderMode,
  DashboardBuilderProps,
  DashboardBuilderSource,
  DashboardBuilderTemplate,
  DashboardBuilderWidget,
  DashboardWidgetSettingsContext,
  DashboardWidgetViewContext,
} from './types';

function SelectionBar({
  selected,
  apply,
}: {
  selected: readonly string[];
  apply: ApplyCommands;
}) {
  if (selected.length < 2) {
    return null;
  }
  const directions = [
    { dx: -1, dy: 0, label: 'Move selection left' },
    { dx: 1, dy: 0, label: 'Move selection right' },
    { dx: 0, dy: -1, label: 'Move selection up' },
    { dx: 0, dy: 1, label: 'Move selection down' },
  ];
  return (
    <ToolbarGroup label={`${selected.length} widgets selected`}>
      {directions.map(({ dx, dy, label }) => (
        <Button
          size="compact"
          key={label}
          onClick={() =>
            apply([{ action: 'moveGroup', ids: selected, dx, dy }])
          }
        >
          {label}
        </Button>
      ))}
      {selected.length === 2 && (
        <Button
          size="compact"
          onClick={() =>
            apply([{ action: 'swap', id: selected[0], otherId: selected[1] }])
          }
        >
          Swap positions
        </Button>
      )}
    </ToolbarGroup>
  );
}

function NestedEditor({
  widget,
  props,
  apply,
  editable,
}: {
  widget: DashboardModelWidget & {
    dashboard: NonNullable<DashboardModelWidget['dashboard']>;
  };
  props: DashboardBuilderProps;
  apply: ApplyCommands;
  editable: boolean;
}) {
  const { dashboard: document, id } = widget;
  const dashboard = useMemo(
    () => createDashboard(document, props.registry),
    [id, props.registry],
  );
  const suppress = useRef(false);
  useLayoutEffect(() => {
    if (!sameDashboardContents(dashboard.getSnapshot(), document)) {
      suppress.current = true;
      dashboard.reset(document);
      suppress.current = false;
    }
  }, [dashboard, document]);
  useLayoutEffect(
    () =>
      dashboard.subscribe((next) => {
        if (editable && !suppress.current) {
          apply([{ action: 'nested', id, dashboard: next }]);
        }
      }),
    [dashboard, id, apply, editable],
  );
  return (
    <DashboardBuilder
      dashboard={dashboard}
      mode={editable ? undefined : 'view'}
      registry={props.registry}
      widgets={props.widgets}
      dataSources={props.dataSources}
      stackBelow={props.stackBelow}
    />
  );
}

function ExpandedWidget({
  widget,
  state,
  props,
}: {
  widget?: DashboardModelWidget;
  state: ReturnType<typeof useBuilder>;
  props: DashboardBuilderProps;
}) {
  return (
    <Dialog
      open={!!widget}
      title={widget ? widgetTitle(widget, props.registry) : 'Widget'}
      closeLabel="Close expanded widget"
      onClose={state.closeExpanded}
      preset={{ className: 'rv-dashboard-builder-expanded' }}
    >
      {widget &&
        (widget.dashboard ? (
          <NestedEditor
            widget={{ ...widget, dashboard: widget.dashboard }}
            props={props}
            apply={state.apply}
            editable={state.context.mode === 'edit'}
          />
        ) : (
          props.widgets[widget.type]?.render({
            widget,
            document: state.context.document,
            preview: false,
          })
        ))}
    </Dialog>
  );
}

function NestedSnapshot({
  document,
  props,
}: {
  document: NonNullable<DashboardModelWidget['dashboard']>;
  props: DashboardBuilderProps;
}) {
  const overview = useMemo(
    () => document.widgets.filter((item) => !item.sectionId),
    [document],
  );
  if (!overview.length) {
    return <p>Nested dashboard</p>;
  }
  return (
    <WidgetGrid
      layout={overview}
      getKey={(item) => item.id}
      options={{ columns: document.settings.columns, rowHeight: 34 }}
      onLayoutChange={() => {}}
    >
      {(widget, bindings) => (
        <section
          {...bindings.root}
          aria-label={widgetTitle(widget, props.registry)}
          data-rv-dashboard-card=""
          data-rv-export={
            props.registry.get(widget.type)?.capabilities?.export === false
              ? 'false'
              : undefined
          }
        >
          <strong>{widgetTitle(widget, props.registry)}</strong>
          {widget.dashboard ? (
            <NestedSnapshot document={widget.dashboard} props={props} />
          ) : (
            props.widgets[widget.type]?.render({
              widget,
              document,
              preview: false,
            })
          )}
        </section>
      )}
    </WidgetGrid>
  );
}

function BuilderWorkspace({
  props,
  state,
  panel,
}: {
  props: DashboardBuilderProps;
  state: ReturnType<typeof useBuilder>;
  panel: string;
}) {
  const { context, editor, section, selected, palette, announce, apply } =
    state;
  const { document, mode } = context;
  const grouped = !!document.sections?.length;
  return (
    <div class="rv-dashboard-builder-workspace" data-inspecting={!!editor}>
      <div
        id={panel}
        role={grouped ? 'tabpanel' : undefined}
        aria-labelledby={grouped ? sectionTabId(panel, section?.id) : undefined}
      >
        {section?.collapsed ? (
          <p>This section is collapsed.</p>
        ) : (
          <BuilderGrid
            {...props}
            context={context}
            layout={state.layout}
            palette={palette}
            sectionId={section?.id}
            selected={selected}
            select={state.selectWidget}
            inspect={state.inspect}
            expand={state.expand}
            apply={apply}
            announce={announce}
            renderNested={(document) => (
              <NestedSnapshot document={document} props={props} />
            )}
          />
        )}
      </div>
      {editor && mode === 'edit' && (
        <Inspector
          {...props}
          key={`${editor.target.id}:${editor.target.type}:${editor.target.replacement}`}
          target={editor.target}
          widget={editor.widget}
          context={context}
          apply={apply}
          close={state.closeInspector}
        />
      )}
    </div>
  );
}

/** Compose a configurable dashboard backed by a controlled model and widget registry. */
export function DashboardBuilder(props: DashboardBuilderProps) {
  const state = useBuilder(props);
  const panel = useId();
  const { context, section, selected, palette, apply } = state;
  const { document, mode, host } = context;
  const editable = mode === 'edit';
  return (
    <section
      ref={host}
      class="rv-dashboard-builder"
      aria-label={props.ariaLabel ?? 'Dashboard builder'}
      data-mode={mode}
    >
      <BuilderToolbar
        {...props}
        context={context}
        palette={palette}
        togglePalette={state.togglePalette}
        setMode={state.setMode}
        modeLocked={props.mode !== undefined && !props.onModeChange}
        apply={apply}
        run={state.run}
        sectionId={section?.id}
      />
      <div class="rv-dashboard-builder-status" role="status">
        {state.message}
      </div>
      {state.error && (
        <div class="rv-dashboard-builder-error" role="alert">
          {state.error}
        </div>
      )}
      {editable && <SelectionBar selected={selected} apply={apply} />}
      {mode !== 'presentation' && (
        <DashboardFilters
          document={document}
          sources={props.dataSources ?? []}
          apply={apply}
        />
      )}
      <DashboardSections
        sections={document.sections ?? []}
        section={section}
        editable={editable}
        panel={panel}
        apply={apply}
        select={state.selectSection}
      />
      <BuilderWorkspace props={props} state={state} panel={panel} />
      <ExpandedWidget widget={state.expanded} state={state} props={props} />
    </section>
  );
}
