/** Shorter lists render every row, so they look and scroll exactly as before. */
export const VIRTUAL_MIN_ROWS = 100;
/** Rows rendered beyond each edge of the visible window. */
export const VIRTUAL_OVERSCAN = 6;

/** How a long list renders only the rows in view. */
export interface VirtualScrollOptions {
  /** Lists with fewer rows render every row. Defaults to 100. */
  readonly minRows?: number;
  /** Rows rendered beyond each edge of the view. Defaults to 6. */
  readonly overscan?: number;
}

/**
 * `false` renders every row; `true` or omitted windows lists of 100 rows or
 * more; options tune when and how much.
 */
export type VirtualScroll = boolean | VirtualScrollOptions;

const wholeNumber = (
  value: number | undefined,
  fallback: number,
  min: number,
) =>
  value !== undefined && Number.isFinite(value)
    ? Math.max(min, Math.floor(value))
    : fallback;

/** The row count where windowing starts and the overscan, or undefined when it is off. */
export function virtualScrollSettings(setting: VirtualScroll | undefined) {
  if (setting === false) {
    return undefined;
  }
  const options = setting && typeof setting === 'object' ? setting : {};
  return {
    minRows: wholeNumber(options.minRows, VIRTUAL_MIN_ROWS, 1),
    overscan: wholeNumber(options.overscan, VIRTUAL_OVERSCAN, 0),
  };
}
/** Rows rendered before the list has a size to measure, such as in tests. */
export const UNMEASURED_ROWS = 30;

/** Rows `start` up to, not including, `end`. */
export interface RowSpan {
  readonly start: number;
  readonly end: number;
}

/** How rows are laid out, in pixels from the top of the list's content. */
export interface RowGeometry {
  /** Distance from one row's top to the next one's. */
  readonly rowHeight: number;
  /** Space between rows, which a spacer must not count twice. */
  readonly gap: number;
  /** Where the first row starts, such as below the list's padding. */
  readonly offset: number;
}

/** The part of the list's content that shows, from the content's top. */
export interface VisibleBand {
  readonly top: number;
  readonly height: number;
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/**
 * The rows in view plus overscan. Always within the list and at least one
 * row long, so a list scrolled away above or below still renders a row to
 * measure.
 */
export function windowSpan(
  count: number,
  geometry: RowGeometry | undefined,
  band: VisibleBand | undefined,
  overscan = VIRTUAL_OVERSCAN,
): RowSpan {
  if (count <= 0) {
    return { start: 0, end: 0 };
  }
  if (!geometry || !band || geometry.rowHeight <= 0) {
    return { start: 0, end: Math.min(count, UNMEASURED_ROWS) };
  }
  const top = band.top - geometry.offset;
  const first = clamp(Math.floor(top / geometry.rowHeight), 0, count - 1);
  const last = clamp(
    Math.ceil((top + band.height) / geometry.rowHeight),
    first + 1,
    count,
  );
  return {
    start: Math.max(0, first - overscan),
    end: Math.min(count, last + overscan),
  };
}

/**
 * The rows to render: the window and the active row, which must exist for
 * `aria-activedescendant` even when it is scrolled away.
 */
export function visibleSpans(
  count: number,
  window: RowSpan,
  active: number,
): RowSpan[] {
  const spans = [window];
  if (
    active >= 0 &&
    active < count &&
    (active < window.start || active >= window.end)
  ) {
    spans.push({ start: active, end: active + 1 });
    spans.sort((a, b) => a.start - b.start);
  }
  return spans;
}

/** The height of a spacer that stands for `rows` rows. */
export const spacerHeight = (rows: number, geometry: RowGeometry) =>
  rows > 0 ? Math.max(0, rows * geometry.rowHeight - geometry.gap) : 0;

/** The band top that shows row `index` whole, or undefined if it does. */
export function revealTop(
  index: number,
  geometry: RowGeometry,
  band: VisibleBand,
): number | undefined {
  const top = geometry.offset + index * geometry.rowHeight;
  const bottom = top + geometry.rowHeight - geometry.gap;
  if (top < band.top) {
    return top;
  }
  if (bottom > band.top + band.height) {
    return bottom - band.height;
  }
  return undefined;
}
