import { useRef, useLayoutEffect } from 'preact/hooks';
import type { RefObject } from 'preact';
import {
  addDashboardWidget,
  arrangeDashboard,
  type DashboardAction,
  type DashboardGapFill,
  type DashboardWidget,
} from '@revolist/ui/native';
import type { WidgetGridChange, WidgetGridOptions } from '@revolist/ui/preact';
import { createWidget, definitions, kindOf, kinds, type Kind } from './data';
import type { useHistory } from './board';
import type { useWidgetMotion } from './motion';

function restoreFocus(host: HTMLElement, id: string) {
  const widget = Array.from(host.children).find(
    (el) => el.getAttribute('data-rv-widget') === id,
  );
  if (widget && !widget.contains(document.activeElement)) {
    widget.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }
  widget?.scrollIntoView({ block: 'nearest' });
}
function instance(kind: Kind) {
  const id = kind + ':' + crypto.getRandomValues(new Uint32Array(2)).join('-');
  return createWidget(kind, id);
}
function describeChange(widget: DashboardWidget, action: DashboardAction) {
  const position =
    action === 'resize'
      ? `${widget.width} columns by ${widget.height} rows`
      : `column ${widget.x + 1}, row ${widget.y + 1}`;
  return definitions[kindOf(widget)][0] + ', ' + position;
}

function layoutChange(
  { change }: ReturnType<typeof useHistory>,
  focus: RefObject<string | undefined>,
  floating: boolean,
) {
  return (
    next: DashboardWidget[],
    { item, action }: WidgetGridChange<DashboardWidget>,
  ) => {
    const name = definitions[kindOf(item)][0];
    if (action === 'remove') {
      focus.current = next[0]?.id;
      change(floating ? next : arrangeDashboard(next), name + ' removed');
      return;
    }
    focus.current = item.id;
    const placed =
      action === 'move' || action === 'resize' ? item.id : undefined;
    change(next, describeChange(item, action), placed);
  };
}

function gridOptions({
  floating,
  gapFill,
  library,
  palette,
  trash,
}: {
  floating: boolean;
  gapFill: DashboardGapFill;
  library: boolean;
  palette: RefObject<HTMLDivElement>;
  trash: RefObject<HTMLDivElement>;
}): WidgetGridOptions<DashboardWidget> {
  return {
    float: floating,
    gapFill,
    get palette() {
      return library && palette.current
        ? {
            element: palette.current,
            create: (key: string) =>
              kinds.includes(key as Kind) ? instance(key as Kind) : undefined,
          }
        : undefined;
    },
    get removeTarget() {
      return trash.current ?? undefined;
    },
    rowHeight: 62,
    gap: 16,
    breakpoints: [
      { id: 'phone', maxWidth: 720, mode: 'stack' as const, gap: 12 },
    ],
  };
}

function useWidgetFocus(
  { grid, play }: ReturnType<typeof useWidgetMotion>,
  widgets: readonly DashboardWidget[],
) {
  const focus = useRef<string>();
  const previousCount = useRef(widgets.length);
  useLayoutEffect(() => {
    if (focus.current) {
      restoreFocus(grid.current!, focus.current);
      focus.current = undefined;
    }
    if (previousCount.current && !widgets.length) {
      grid.current
        ?.closest('.sales-frame')
        ?.querySelector<HTMLElement>('.sales-actions [aria-label="Add widget"]')
        ?.focus();
    }
    previousCount.current = widgets.length;
    play();
  }, [widgets]);
  return focus;
}

function layoutSettings({
  widgets,
  update,
  fixedBefore,
}: ReturnType<typeof useHistory>) {
  return {
    setGapFill: (gapFill: DashboardGapFill) =>
      update({ gapFill }, 'Fill gaps ' + gapFill),
    fixSizes(fixed: boolean) {
      const previous = fixed
        ? widgets.filter((w) => w.noResize).map((w) => w.id)
        : undefined;
      const next = widgets.map((w) => ({
        ...w,
        noResize: fixed || !!fixedBefore?.includes(w.id),
      }));
      update(
        { widgets: next, fixedBefore: previous },
        fixed ? 'All widget sizes fixed' : 'Individual sizes restored',
      );
    },
    setFloating: (floating: boolean) =>
      update(
        {
          floating,
          widgets: floating ? widgets : arrangeDashboard(widgets),
        },
        floating ? 'Auto-pack off' : 'Auto-pack on',
      ),
  };
}

export function useBoard(
  history: ReturnType<typeof useHistory>,
  library: boolean,
  motion: ReturnType<typeof useWidgetMotion>,
) {
  const palette = useRef<HTMLDivElement>(null);
  const trash = useRef<HTMLDivElement>(null);
  const { floating, gapFill } = history;
  const { widgets, change } = history;
  const focus = useWidgetFocus(motion, widgets);
  const onLayoutChange = layoutChange(history, focus, floating);
  const options = gridOptions({ floating, gapFill, library, palette, trash });
  function add(kind: Kind) {
    const entry = instance(kind);
    focus.current = entry.id;
    change(
      addDashboardWidget<DashboardWidget>(widgets, entry),
      definitions[kind][0] + ' added',
    );
  }
  function remove(w: DashboardWidget) {
    const rest = widgets.filter((item) => item !== w);
    const next = floating ? rest : arrangeDashboard(rest);
    focus.current = next[Math.min(widgets.indexOf(w), next.length - 1)]?.id;
    change(next, definitions[kindOf(w)][0] + ' removed');
  }
  function toggle(w: DashboardWidget, key: 'locked' | 'noResize') {
    focus.current = w.id;
    const label = key === 'locked' ? 'Position lock' : 'Fixed size';
    const updated = widgets.map((item) =>
      item === w ? { ...w, [key]: !w[key] } : item,
    );
    change(
      updated,
      definitions[kindOf(w)][0] + ', ' + label + (w[key] ? ' off' : ' on'),
    );
  }
  return {
    grid: motion.grid,
    options,
    onLayoutChange,
    gapFill,
    ...layoutSettings(history),
    add,
    remove,
    toggle,
    palette,
    trash,
    floating,
    widgets,
    change,
    reset: history.reset,
  };
}
