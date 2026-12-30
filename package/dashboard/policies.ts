import type { DashboardAction, DashboardWidget } from './layout';

export type DashboardCollision =
  | 'auto'
  | 'push'
  | 'swap'
  | 'prevent'
  | 'reorder';
export type DashboardCompaction = 'vertical' | 'none';
export type DashboardResizeEdge =
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | 'nw';

export interface DashboardConstraintContext {
  action: Exclude<DashboardAction, 'remove'>;
  current?: Readonly<DashboardWidget>;
  candidate: Readonly<DashboardWidget>;
  columns: number;
}

/** Return false to reject a candidate before collision handling. Keep constraints pure. */
export type DashboardConstraint = (
  context: DashboardConstraintContext,
) => boolean;

export interface DashboardPolicy {
  /** Controls occupied destinations. The default retains automatic reordering. */
  collision?: DashboardCollision;
  /** Enables vertical packing or preserves open rows. Overrides float when provided. */
  compaction?: DashboardCompaction;
  /** Preserve empty rows when moving or resizing other widgets. */
  float?: boolean;
  constraints?: readonly DashboardConstraint[];
}

export function usesFloat({ compaction, float = false }: DashboardPolicy) {
  return compaction === undefined ? float : compaction === 'none';
}

export function isResizeEdge(value: unknown): value is DashboardResizeEdge {
  return typeof value === 'string' && /^(n|ne|e|se|s|sw|w|nw)$/.test(value);
}

/** Require a width-to-height ratio in grid tracks for user sizing. */
export function dashboardAspectRatio(
  ratio: number,
  tolerance = 0,
): DashboardConstraint {
  if (
    !Number.isFinite(ratio) ||
    ratio <= 0 ||
    !Number.isFinite(tolerance) ||
    tolerance < 0
  ) {
    throw new RangeError('Invalid dashboard aspect ratio or tolerance');
  }
  return ({ action, candidate }) =>
    action === 'move' ||
    Math.abs(candidate.width / candidate.height - ratio) <= tolerance;
}

export function allowsPlacement(
  constraints: DashboardPolicy['constraints'],
  context: DashboardConstraintContext,
) {
  return constraints?.every((constraint) => constraint(context)) ?? true;
}
