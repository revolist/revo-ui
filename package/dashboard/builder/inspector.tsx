import { Fragment, h } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Button } from '../../controls';
import { Input } from '../../native-control';
import type { DashboardCommand, DashboardModelWidget } from '../model';
import { useInspector } from './inspector-state';
import { Choice, ConfigFields, DataFields } from './fields';
import type { DashboardBuilderContext, DashboardBuilderProps } from './types';

export interface InspectorTarget {
  id: string;
  type: string;
  replacement: boolean;
}

export interface InspectorProps extends Pick<
  DashboardBuilderProps,
  'registry' | 'widgets' | 'dataSources'
> {
  target: InspectorTarget;
  widget: DashboardModelWidget;
  context: DashboardBuilderContext;
  close(): void;
  apply(commands: readonly DashboardCommand[]): boolean;
}

function WidgetSize({
  widget,
  width,
  height,
  resize,
}: {
  widget: DashboardModelWidget;
  width: number;
  height: number;
  resize(width: number, height: number): void;
}) {
  return (
    <div class="rv-dashboard-builder-size">
      <label class="rv-dashboard-builder-field">
        Width in columns
        <Input
          type="number"
          min={widget.minWidth ?? 1}
          max={widget.maxWidth}
          value={width || ''}
          onInput={(event) =>
            resize(event.currentTarget.valueAsNumber || 0, height)
          }
        />
      </label>
      <label class="rv-dashboard-builder-field">
        Height in rows
        <Input
          type="number"
          min={widget.minHeight ?? 1}
          max={widget.maxHeight}
          value={height || ''}
          onInput={(event) =>
            resize(width, event.currentTarget.valueAsNumber || 0)
          }
        />
      </label>
    </div>
  );
}

function InspectorPreview({
  props,
  state,
}: {
  props: InspectorProps;
  state: ReturnType<typeof useInspector>;
}) {
  const { context, widgets } = props;
  const { definition, preview, type, valid } = state;
  if (!preview || !valid) {
    return null;
  }
  return (
    <section class="rv-dashboard-builder-preview" aria-label="Widget preview">
      <strong>Preview {definition?.title ?? type}</strong>
      <small>
        {preview.width} columns × {preview.height} rows
      </small>
      {widgets[type]?.render({
        widget: preview,
        document: context.document,
        preview: true,
      })}
    </section>
  );
}

type InspectorState = ReturnType<typeof useInspector>;

function InspectorFields({
  props,
  state,
}: {
  props: InspectorProps;
  state: InspectorState;
}) {
  const { registry, widget, target, widgets, dataSources } = props;
  const { type, config, binding, width, height } = state;
  const view = widgets[type];
  return (
    <>
      {target.replacement && (
        <Choice
          label="Widget type"
          value={type}
          items={registry
            .list()
            .map(({ type, title }) => ({ value: type, label: title }))}
          change={state.chooseType}
        />
      )}
      <ConfigFields
        fields={view?.fields ?? []}
        config={config}
        change={state.setConfig}
      />
      {dataSources?.length ? (
        <DataFields
          sources={dataSources}
          binding={binding}
          change={state.setBinding}
        />
      ) : null}
      {view?.settings?.({
        config,
        binding,
        setConfig: state.setConfig,
        setBinding: state.setBinding,
      })}
      {!target.replacement && !widget.locked && !widget.noResize && (
        <WidgetSize
          widget={widget}
          width={width}
          height={height}
          resize={state.setSize}
        />
      )}
    </>
  );
}

function InspectorFeedback({ state }: { state: InspectorState }) {
  const {
    stale,
    invalidBinding,
    invalidConfig,
    valid,
    fits,
    canResize,
    resize,
    allowResize,
  } = state;
  return (
    <>
      {stale && (
        <p role="alert">
          This widget changed. Close and reopen the editor to continue.
        </p>
      )}
      {invalidBinding && <p role="alert">{invalidBinding}</p>}
      {invalidConfig && <p role="alert">Review the widget settings.</p>}
      {valid && !fits && (
        <p>
          {canResize
            ? 'Changing widget type requires a different size.'
            : 'This widget does not fit in the current layout.'}
        </p>
      )}
      {canResize && (
        <label class="rv-dashboard-builder-check">
          <Input
            type="checkbox"
            checked={resize}
            onChange={(event) => allowResize(event.currentTarget.checked)}
          />
          Resize this widget
        </label>
      )}
    </>
  );
}

export function Inspector(props: InspectorProps) {
  const { target, close } = props;
  const state = useInspector(props);
  const title = target.replacement ? 'Replace widget' : 'Configure widget';
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus(), []);

  return (
    <aside
      class="rv-dashboard-builder-inspector"
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <h3 ref={heading} tabIndex={-1}>
        {title}
      </h3>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          state.submit();
        }}
      >
        <InspectorFields props={props} state={state} />
        <InspectorFeedback state={state} />
        <InspectorPreview props={props} state={state} />
        <div class="rv-dashboard-builder-actions">
          <Button type="button" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!state.canSubmit}>
            {state.replacing ? 'Replace' : 'Apply'}
          </Button>
        </div>
      </form>
    </aside>
  );
}
