import { h, type ComponentChildren } from 'preact';
import { ButtonControl as Button } from '@revolist/ui/native-control';
import { Tooltip, type WidgetGridBindings } from '@revolist/ui/preact';
import type { DashboardWidget } from '@revolist/ui/native';
import { Icon } from './icons';
import { Action } from './toolbar';
import type { useBoard } from './workspace';

function HandleTooltip({ children }: { children: ComponentChildren }) {
  return (
    <Tooltip
      text="Drag or use arrow keys"
      delay={350}
      trigger={['hover']}
      onBeforeOpenChange={(open, { event }) =>
        !open || !(event instanceof MouseEvent && event.buttons)
      }
    >
      {children}
    </Tooltip>
  );
}

function ResizeHandles({
  name,
  resize,
}: {
  name: string;
  resize: WidgetGridBindings['resize'];
}) {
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
      <HandleTooltip>
        <Button
          unstyled
          {...resize}
          aria-label={'Resize ' + name}
          aria-description="Use arrow keys to resize"
        >
          <Icon name="resize" />
        </Button>
      </HandleTooltip>
    </>
  );
}

function WidgetHeader({
  move,
  widget,
  name,
  remove,
  toggle,
  expand,
}: {
  move: WidgetGridBindings['move'];
  widget: DashboardWidget;
  name: string;
  remove: () => void;
  toggle: ReturnType<typeof useBoard>['toggle'];
  expand: () => void;
}) {
  return (
    <header class="gallery-panel-heading">
      {!widget.locked ? (
        <HandleTooltip>
          <Button
            unstyled
            {...move}
            aria-label={'Move ' + name}
            aria-description="Use arrow keys to move"
          >
            <Icon name="drag" />
            <span class="sales-widget-title">{name}</span>
          </Button>
        </HandleTooltip>
      ) : (
        <span class="sales-widget-title">{name}</span>
      )}
      <div class="sales-widget-tools">
        <Action name="focus" label={'Expand ' + name} run={expand} />
        {!widget.locked && (
          <Action
            name={widget.noResize ? 'fixed' : 'size'}
            pressed={!!widget.noResize}
            label={'Fix size of ' + name}
            run={() => toggle(widget, 'noResize')}
          />
        )}
        <Action
          name={widget.locked ? 'locked' : 'unlock'}
          label={(widget.locked ? 'Unlock ' : 'Lock ') + name}
          run={() => toggle(widget, 'locked')}
        />
        {!widget.locked && (
          <Action name="remove" label={'Remove ' + name} run={remove} />
        )}
      </div>
    </header>
  );
}

export function WidgetFrame({
  bindings,
  widget,
  name,
  children,
  remove,
  toggle,
  expand,
  headerActions = 'hover',
}: Omit<Parameters<typeof WidgetHeader>[0], 'move'> & {
  headerActions?: 'hover' | 'always';
  bindings: WidgetGridBindings;
  children: ComponentChildren;
}) {
  return (
    <article
      {...bindings.root}
      class="gallery-panel"
      data-locked={!!widget.locked}
      data-header-actions={headerActions}
      aria-label={name}
    >
      <WidgetHeader
        move={bindings.move}
        widget={widget}
        name={name}
        remove={remove}
        toggle={toggle}
        expand={expand}
      />
      {children}
      {!widget.locked && !widget.noResize && (
        <ResizeHandles name={name} resize={bindings.resize} />
      )}
    </article>
  );
}
