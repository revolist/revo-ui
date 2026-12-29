import { arrangeDashboard, editDashboardWidget } from '../arrange';
import { moveDashboardWidgets, swapDashboardWidgets } from '../commands';
import {
  addDashboardWidget,
  isDashboardLayout,
  type DashboardWidget,
} from '../layout';
import {
  dashboardColumns,
  dashboardWidgets,
  sectionWidgets,
  widgetGeometry,
} from './document';
import type {
  DashboardCommand,
  DashboardDocument,
  DashboardModelWidget,
} from './types';

type GeometryCommand = Extract<
  DashboardCommand,
  {
    action: 'layout' | 'move' | 'resize' | 'swap' | 'moveGroup' | 'arrange';
  }
>;

export function getWidget(document: DashboardDocument, id: string) {
  const widget = document.widgets.find((item) => item.id === id);
  if (!widget) {
    throw new RangeError(`Unknown dashboard widget "${id}"`);
  }
  return widget;
}

export function checkSection(document: DashboardDocument, id?: string) {
  if (
    id !== undefined &&
    !document.sections?.some((section) => section.id === id)
  ) {
    throw new RangeError(`Unknown dashboard section "${id}"`);
  }
}

export function updateWidget(
  document: DashboardDocument,
  id: string,
  update: Partial<DashboardModelWidget>,
): DashboardDocument {
  getWidget(document, id);
  return {
    ...document,
    widgets: document.widgets.map((item) =>
      item.id === id ? { ...item, ...update } : item,
    ),
  };
}

function withGeometry(
  widget: DashboardModelWidget,
  item: DashboardWidget,
): DashboardModelWidget {
  const { x, y, width, height, pinnedAxis } = item;
  return { ...widget, x, y, width, height, pinnedAxis };
}

function checkProtectedWidget(widget: DashboardWidget, next: DashboardWidget) {
  const moved = next.x !== widget.x || next.y !== widget.y;
  const resized = next.width !== widget.width || next.height !== widget.height;
  if ((widget.locked && (moved || resized)) || (widget.noResize && resized)) {
    throw new RangeError(`Cannot change the geometry of widget "${widget.id}"`);
  }
}

function checkLayoutChange(
  before: readonly DashboardModelWidget[],
  after: readonly DashboardWidget[],
  columns: number,
) {
  const expected = new Set(before.map(({ id }) => id));
  if (
    !isDashboardLayout(after, columns) ||
    after.length !== expected.size ||
    after.some(({ id }) => !expected.has(id))
  ) {
    throw new RangeError('Invalid dashboard layout update');
  }
  const byId = new Map(after.map((item) => [item.id, item]));
  for (const widget of before) {
    const next = byId.get(widget.id);
    if (!next) {
      continue;
    }
    checkProtectedWidget(widget, next);
  }
}

function updateBreakpoint(
  document: DashboardDocument,
  command: Extract<DashboardCommand, { action: 'layout' }>,
): DashboardDocument {
  const { breakpoint, sectionId, layout } = command;
  const before = dashboardWidgets(document, { sectionId, breakpoint });
  const layouts = document.breakpointLayouts ?? [];
  const previous = layouts.find((entry) => entry.id === breakpoint);
  const columns =
    command.columns ?? previous?.columns ?? dashboardColumns(document.settings);
  const ids = new Set(layout.map(({ id }) => id));
  checkLayoutChange(before, layout, columns);
  const items = (previous?.items ?? []).filter(({ id }) => !ids.has(id));
  return {
    ...document,
    breakpointLayouts: [
      ...layouts.filter(({ id }) => id !== breakpoint),
      {
        id: breakpoint!,
        columns,
        items: [...items, ...layout.map(widgetGeometry)],
      },
    ],
  };
}

export function updateLayout(
  document: DashboardDocument,
  command: Extract<DashboardCommand, { action: 'layout' }>,
): DashboardDocument {
  checkSection(document, command.sectionId);
  if (command.breakpoint !== undefined) {
    return updateBreakpoint(document, command);
  }
  const { layout, sectionId } = command;
  const before = sectionWidgets(document, sectionId);
  const columns = dashboardColumns(document.settings);
  checkLayoutChange(before, layout, columns);
  const geometry = new Map(layout.map((item) => [item.id, item]));
  return {
    ...document,
    widgets: document.widgets.map((widget) => {
      const item = geometry.get(widget.id);
      return item ? withGeometry(widget, item) : widget;
    }),
  };
}

function automaticLayout(
  document: DashboardDocument,
  sectionId: string | undefined,
  command: Exclude<GeometryCommand, { action: 'layout' }>,
) {
  const widgets = sectionWidgets(document, sectionId);
  const columns = dashboardColumns(document.settings);
  if (command.action === 'arrange') {
    return arrangeDashboard(widgets, columns);
  }
  if (command.action === 'moveGroup') {
    const { ids, dx, dy } = command;
    const updated = moveDashboardWidgets(widgets, ids, { dx, dy }, columns);
    if (updated === widgets && ids.length && (dx || dy)) {
      throw new RangeError('The selected widgets cannot move there');
    }
    return updated;
  }
  if (command.action === 'swap') {
    const { id, otherId } = command;
    const updated = swapDashboardWidgets(widgets, id, otherId, columns);
    if (updated === widgets && id !== otherId) {
      throw new RangeError('The widgets cannot swap positions');
    }
    return updated;
  }
  return editDashboardWidget(widgets, command.id, command, {
    ...document.settings,
    columns,
  });
}

function actionSection(
  document: DashboardDocument,
  command: Exclude<GeometryCommand, { action: 'layout' }>,
) {
  if (command.action === 'arrange') {
    return command.sectionId;
  }
  const id = command.action === 'moveGroup' ? command.ids[0] : command.id;
  return id === undefined ? undefined : getWidget(document, id).sectionId;
}

export function editGeometry(
  document: DashboardDocument,
  command: GeometryCommand,
) {
  if (command.action === 'layout') {
    return updateLayout(document, command);
  }
  const sectionId = actionSection(document, command);
  const layout = automaticLayout(document, sectionId, command);
  return updateLayout(document, { action: 'layout', sectionId, layout });
}

/** Populate the widget's alternate positions without changing other widgets. */
export function addToBreakpoints(
  document: DashboardDocument,
  widget: DashboardModelWidget,
) {
  return document.breakpointLayouts?.map((breakpoint) => {
    const original = dashboardWidgets(document, {
      sectionId: widget.sectionId,
      breakpoint: breakpoint.id,
    }).filter((item) => item.id !== widget.id);
    const width = Math.min(widget.width, breakpoint.columns);
    const next = addDashboardWidget(
      original,
      { ...widget, width },
      breakpoint.columns,
    );
    const position = next.find(({ id }) => id === widget.id)!;
    return {
      ...breakpoint,
      items: [...breakpoint.items, widgetGeometry(position)],
    };
  });
}
