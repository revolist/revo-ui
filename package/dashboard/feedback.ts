import type { Board } from './drag';
import type { WidgetRect } from './geometry';
import type { DashboardAction, DashboardWidget } from './layout';

export interface DashboardAnnouncement {
  status: 'changed' | 'blocked' | 'cancelled';
  action: DashboardAction;
  id: string;
  box?: Readonly<WidgetRect>;
  blocker?: string;
  displaced: readonly string[];
  breakpoint?: string;
}

export function announceChange<T extends DashboardWidget>(
  board: Board<T>,
  next: readonly T[],
  id: string,
  action: DashboardAction,
) {
  if (!board.announce) {
    return;
  }
  const old = new Map(board.widgets.map((item) => [item.id, item]));
  const displaced = next
    .filter(({ id: key, x, y }) => {
      const before = old.get(key);
      return key !== id && before && (before.x !== x || before.y !== y);
    })
    .map((item) => item.id);
  const box = next.find((item) => item.id === id);
  board.announce({ status: 'changed', action, id, box, displaced });
}

export function announceRejected<T extends DashboardWidget>(
  board: Board<T>,
  action: DashboardAction,
  id: string,
  blocker?: DashboardWidget,
) {
  if (blocker) {
    board.announce?.({
      status: 'blocked',
      action,
      id,
      blocker: blocker.id,
      displaced: [],
    });
  }
}
