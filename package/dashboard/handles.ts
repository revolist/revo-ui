import type { Handle } from './drag';
import { cornerResizeOnly } from './gap-fill';
import type { DashboardGapFill, DashboardWidget } from './layout-model';
import { isResizeEdge } from './policies';

export function resizeHandleAllowed(
  item: DashboardWidget,
  edge: string,
  gapFill?: DashboardGapFill,
) {
  return (
    isResizeEdge(edge) &&
    (!item.resizeHandles || item.resizeHandles.includes(edge)) &&
    (edge === 'se' || !cornerResizeOnly(item, gapFill))
  );
}

function handleAllowed(
  item: DashboardWidget,
  action: Handle<DashboardWidget>['action'],
  edge: string,
  gapFill?: DashboardGapFill,
) {
  if (item.locked) {
    return false;
  }
  return action === 'move'
    ? !item.noMove
    : !item.noResize && resizeHandleAllowed(item, edge, gapFill);
}

export function readHandle<T extends DashboardWidget>(
  host: HTMLElement,
  event: Event,
  widgets: readonly T[],
  gapFill?: DashboardGapFill,
): Handle<T> | undefined {
  const control = (event.target as Element).closest<HTMLElement>(
    '[data-rv-move],[data-rv-resize]',
  );
  const node = control?.closest<HTMLElement>('[data-rv-widget]');
  if (
    !control ||
    node?.parentElement !== host ||
    control.matches(':disabled')
  ) {
    return;
  }
  const item = widgets.find((w) => w.id === node.dataset.rvWidget);
  const action = control.hasAttribute('data-rv-resize') ? 'resize' : 'move';
  const edge = control.dataset.rvResize || 'se';
  if (!item || !handleAllowed(item, action, edge, gapFill)) {
    return;
  }
  return { node, control, item, action, edge };
}
