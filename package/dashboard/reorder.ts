import { intersects } from './geometry';
import type { DashboardDelta, DashboardWidget } from './layout';

/** Keep a vertical drag in its lane while the pointer grazes the next column. */
export function snapVertical<T extends DashboardWidget>(
  widgets: readonly T[],
  from: T,
  target: T,
) {
  if (target.y === from.y || Math.abs(target.x - from.x) > from.width / 2) {
    return target;
  }
  let nearest: T | undefined;
  let distance = Infinity;
  for (const other of widgets) {
    if (
      other.id === from.id ||
      other.x !== from.x ||
      other.width !== from.width ||
      other.height !== from.height ||
      !intersects(other, target)
    ) {
      continue;
    }
    const offset = Math.abs(other.y - target.y);
    if (offset <= distance) {
      nearest = other;
      distance = offset;
    }
  }
  if (!nearest) {
    return target;
  }
  if (distance > Math.abs(from.y - target.y)) {
    return from;
  }
  return { ...target, x: nearest.x, y: nearest.y };
}

/** Reorder in the original row, preserving gaps and the footprint of other rows. */
export function reorderRow<T extends DashboardWidget>(
  widgets: readonly T[],
  from: T,
  target: T,
  delta: DashboardDelta,
) {
  if (target.y !== from.y) {
    return;
  }
  const right = target.x > from.x;
  const leading = right ? target.x + target.width : target.x;
  const row = widgets.filter(
    (other) => other.y === from.y && other.id !== from.id,
  );
  if (!row.some((other) => intersects(other, target))) {
    return;
  }
  const crossed = row.filter((other) =>
    right
      ? other.x > from.x && other.x < leading
      : other.x < from.x && other.x + other.width > leading,
  );
  const locked = crossed.find((other) => other.locked);
  if (locked) {
    delta.onBlocked?.(locked);
    return widgets;
  }
  const moving = crossed.filter((other) => {
    if (!delta.preview) {
      return true;
    }
    const midpoint = other.x + other.width / 2;
    return right ? leading >= midpoint : leading <= midpoint;
  });
  if (!moving.length) {
    return widgets;
  }
  const x = right
    ? Math.max(...moving.map((w) => w.x + w.width)) - from.width
    : Math.min(...moving.map((w) => w.x));
  const shift = right ? -from.width : from.width;
  const changed = new Set(moving);
  const result = widgets.map((other) => {
    if (other.id === from.id) {
      return { ...from, x };
    }
    return changed.has(other) ? { ...other, x: other.x + shift } : other;
  });
  return validateRow(result, widgets, from, delta);
}

function validateRow<T extends DashboardWidget>(
  result: T[],
  widgets: readonly T[],
  from: T,
  delta: DashboardDelta,
) {
  // An unequal height can intersect a lower row. Do not silently displace it.
  for (const box of result) {
    if (box.y !== from.y) {
      continue;
    }
    const blocker = result.find(
      (other) => other !== box && intersects(box, other),
    );
    if (blocker) {
      delta.onBlocked?.(blocker);
      return widgets;
    }
  }
  return result.sort((a, b) => a.y - b.y || a.x - b.x);
}

export function placeBelowCrossed<T extends DashboardWidget>(
  widgets: readonly T[],
  from: T,
  target: T,
) {
  if (target.y <= from.y) {
    return;
  }
  const others = widgets.filter((widget) => widget.id !== from.id);
  const hitsLock = (box: DashboardWidget) =>
    others.some((widget) => widget.locked && intersects(widget, box));
  if (hitsLock(target)) {
    return;
  }
  let y = target.y;
  let changed = false;
  const lifted = others.map((widget) => {
    const crossed = widget.y > from.y && widget.y <= target.y;
    if (widget.locked || !crossed || !intersects(widget, target)) {
      return widget;
    }
    const candidate = { ...widget, y: from.y };
    // Promote only into free space in the row the dragged widget is vacating.
    const occupied = others.some(
      (other) => other !== widget && intersects(other, candidate),
    );
    if (occupied || !intersects(candidate, from)) {
      return widget;
    }
    changed = true;
    y = Math.max(y, candidate.y + candidate.height);
    return candidate;
  });
  const below = { ...target, y };
  if (changed && !hitsLock(below)) {
    return { widgets: lifted, target: below };
  }
}
