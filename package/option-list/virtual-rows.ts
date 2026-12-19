import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  revealTop,
  spacerHeight,
  visibleSpans,
  windowSpan,
  type RowGeometry,
  type RowSpan,
  type VisibleBand,
} from './virtual-geometry';

export { VIRTUAL_MIN_ROWS } from './virtual-geometry';

/**
 * The element that scrolls the list: the list or an ancestor below the page
 * root. Undefined means the page itself scrolls it, even when `html` or
 * `body` carries the overflow.
 */
function scrollContainer(list: HTMLElement): HTMLElement | undefined {
  const { body, documentElement, defaultView } = list.ownerDocument;
  for (
    let node: HTMLElement | null = list;
    node && node !== body && node !== documentElement;
    node = node.parentElement
  ) {
    const overflow = defaultView?.getComputedStyle(node).overflowY ?? '';
    if (/auto|scroll|overlay/.test(overflow)) {
      return node;
    }
  }
  return undefined;
}

/**
 * The visible band of the list's content: its scroller's box, cut to the
 * window, so a scroller taller than the window or not overflowing at all
 * still renders only what shows.
 */
function viewportOf(list: HTMLElement) {
  const box = scrollContainer(list);
  const bounds = list.getBoundingClientRect();
  const contentTop =
    box === list ? bounds.top + list.clientTop - list.scrollTop : bounds.top;
  const windowHeight = list.ownerDocument.defaultView?.innerHeight ?? 0;
  let visibleTop = 0;
  let visibleBottom = windowHeight;
  if (box) {
    const boxTop = box.getBoundingClientRect().top + box.clientTop;
    visibleTop = Math.max(boxTop, 0);
    visibleBottom = Math.min(boxTop + box.clientHeight, windowHeight);
  }
  const band: VisibleBand = {
    top: visibleTop - contentTop,
    height: Math.max(0, visibleBottom - visibleTop),
  };
  return { box, band };
}

const px = (value: string | undefined) => parseFloat(value ?? '') || 0;

/** Row geometry from one rendered row and the list's own style. */
function measureGeometry(
  list: HTMLElement,
  row: HTMLElement,
  box: HTMLElement | undefined,
  itemHeight: number,
): RowGeometry {
  const view = list.ownerDocument.defaultView!;
  const style = view.getComputedStyle(list);
  const rowStyle = view.getComputedStyle(row);
  const gap = px(style.rowGap);
  const top = px(rowStyle.marginTop);
  const bottom = px(rowStyle.marginBottom);
  // Margins of stacked blocks collapse; grid and flex items keep both.
  const margins = /grid|flex/.test(style.display)
    ? top + bottom
    : Math.max(top, bottom);
  return {
    rowHeight: itemHeight + margins + gap,
    gap,
    offset:
      (box === list ? 0 : px(style.borderTopWidth)) + px(style.paddingTop),
  };
}

const renderedRows = (list: HTMLElement) =>
  Array.from(list.children).filter((child): child is HTMLElement =>
    child.hasAttribute('data-row'),
  );

interface WindowState {
  readonly geometry?: RowGeometry;
  readonly window: RowSpan;
  /**
   * The row count at which rendered rows differed in height; the list then
   * renders every row until its rows change.
   */
  readonly mixedAt?: number;
}

/**
 * The next state from what is rendered now. Geometry changes only when
 * every rendered row agrees on a new height, such as after styles or fonts
 * load; a window that moves over rows of one height cannot change it, so
 * it settles.
 */
function nextState(
  list: HTMLElement,
  count: number,
  state: WindowState,
  overscan: number,
): WindowState {
  const { box, band } = viewportOf(list);
  const rows = renderedRows(list);
  const heights = rows.map((row) => row.getBoundingClientRect().height);
  if (heights.some((height) => Math.abs(height - heights[0]) > 0.5)) {
    return { ...state, mixedAt: count };
  }
  let { geometry } = state;
  if (rows.length > 0 && heights[0] > 0) {
    // A theme or breakpoint can change the spacing without resizing the rows.
    const measured = measureGeometry(list, rows[0], box, heights[0]);
    if (
      !geometry ||
      measured.gap !== geometry.gap ||
      measured.offset !== geometry.offset ||
      Math.abs(measured.rowHeight - geometry.rowHeight) > 0.01
    ) {
      geometry = measured;
    }
  }
  const window = windowSpan(count, geometry, band, overscan);
  if (
    geometry === state.geometry &&
    window.start === state.window.start &&
    window.end === state.window.end
  ) {
    return state;
  }
  return { geometry, window };
}

function revealIndex(list: HTMLElement, index: number, geometry: RowGeometry) {
  const { box, band } = viewportOf(list);
  const target = revealTop(index, geometry, band);
  if (target === undefined) {
    return;
  }
  const delta = target - band.top;
  if (box) {
    // At its scroll boundary, the list still owns the reveal. Scrolling
    // the page here can move a popup's trigger away from its menu.
    box.scrollTop += delta;
    return;
  }
  const { body, defaultView } = list.ownerDocument;
  // The page root scrolls the list: the window, or a body that overflows.
  const bodyScrolls = body.scrollHeight > body.clientHeight + 1;
  if (bodyScrolls) {
    body.scrollTop += delta;
  }
  if (!bodyScrolls || body.scrollTop === 0) {
    defaultView?.scrollBy(0, delta);
  }
}

export interface VirtualRowsOptions {
  readonly list: HTMLElement | null;
  readonly count: number;
  /**
   * When to window, from the host's `virtualScroll`; undefined renders every
   * row. Lists with headings between rows have no even spacing to window.
   */
  readonly settings?: { readonly minRows: number; readonly overscan: number };
  /** The active row, which stays rendered; -1 for none. */
  readonly active: number;
}

export interface VirtualRows {
  readonly spans: readonly RowSpan[];
  /** The height of a spacer that stands for `count` rows. */
  spacerHeight(count: number): number;
  /** Scrolls row `index` into view from its index, rendered or not. */
  reveal(index: number): void;
}

const INITIAL: WindowState = { window: windowSpan(0, undefined, undefined) };

/**
 * Renders a long list as a window of rows between spacers. Rows must share
 * one height; when rendered rows differ, the list renders every row.
 */
export function useVirtualRows(
  options: VirtualRowsOptions,
): VirtualRows | undefined {
  const { list, count, active, settings } = options;
  const [state, setState] = useState(INITIAL);
  const minRows = settings?.minRows ?? Infinity;
  const overscan = settings?.overscan ?? 0;
  const usable = !!settings && state.mixedAt !== count;
  const on = usable && count >= minRows;
  const measured = usable && count >= minRows / 2;
  const latest = useRef({ state, count, active, measured, minRows, overscan });
  latest.current = { state, count, active, measured, minRows, overscan };
  // Until rows are measured the spacers have no height, so a host that
  // revealed the active row on open scrolled to the wrong place. Once the
  // spacers have their height, the active row is revealed again.
  const revealPending = useRef(false);

  const update = () => {
    const now = latest.current;
    // Lists near the threshold are measured too, so a list that grows past
    // it has spacers of the right height at once and keeps its scroll place.
    if (!list || !now.measured) {
      return;
    }
    if (
      revealPending.current &&
      now.count >= now.minRows &&
      now.state.geometry &&
      now.active >= 0
    ) {
      revealPending.current = false;
      revealIndex(list, now.active, now.state.geometry);
    }
    const next = nextState(list, now.count, now.state, now.overscan);
    if (next !== now.state) {
      revealPending.current ||=
        now.count >= now.minRows && !now.state.geometry && !!next.geometry;
      setState(next);
    }
  };

  useLayoutEffect(update, [list, on, measured, count, active, overscan, state]);
  useScrollUpdates(list, on, update);

  if (!on) {
    return undefined;
  }
  const window = state.geometry
    ? state.window
    : windowSpan(count, undefined, undefined);
  const { geometry } = state;
  return {
    spans: visibleSpans(count, window, active),
    spacerHeight: (rows) => (geometry ? spacerHeight(rows, geometry) : 0),
    reveal: (index) => {
      if (list && geometry) {
        revealIndex(list, index, geometry);
      }
    },
  };
}

/**
 * Measures again whenever the list or anything around it scrolls or
 * changes size, so a scroller that changes later is still followed.
 */
function useScrollUpdates(
  list: HTMLElement | null,
  on: boolean,
  update: () => void,
) {
  const latest = useRef(update);
  latest.current = update;
  useLayoutEffect(() => {
    const view = list?.ownerDocument.defaultView;
    if (!list || !on || !view) {
      return;
    }
    const run = () => latest.current();
    const scrolled = (event: Event) => {
      const target = event.target as Node | null;
      if (target === list.ownerDocument || target?.contains(list)) {
        run();
      }
    };
    const options = { capture: true, passive: true };
    list.ownerDocument.addEventListener('scroll', scrolled, options);
    view.addEventListener('resize', run);
    // Updating spacers resizes the list. Do that outside the observer's delivery
    // cycle to avoid a ResizeObserver loop error when layout changes.
    let resizeFrame: number | undefined;
    const queueResize = () => {
      if (resizeFrame === undefined) {
        resizeFrame = view.requestAnimationFrame(() => {
          resizeFrame = undefined;
          run();
        });
      }
    };
    const resize = view.ResizeObserver
      ? new view.ResizeObserver(queueResize)
      : null;
    resize?.observe(list);
    const box = scrollContainer(list);
    if (box && box !== list) {
      resize?.observe(box);
    }
    return () => {
      list.ownerDocument.removeEventListener('scroll', scrolled, options);
      view.removeEventListener('resize', run);
      resize?.disconnect();
      if (resizeFrame !== undefined) {
        view.cancelAnimationFrame(resizeFrame);
      }
    };
  }, [list, on]);
}
