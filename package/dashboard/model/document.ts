import { isDashboardLayout, isGapFill, type DashboardWidget } from '../layout';
import { copyJson, integer, record, string } from './json';
import { checkConfig, requireDefinition } from './registry';
import type {
  DashboardBreakpointLayout,
  DashboardDataBinding,
  DashboardDocument,
  DashboardFilter,
  DashboardModelWidget,
  DashboardRegistry,
  DashboardSettings,
  DashboardTemplate,
} from './types';

const maxDepth = 8;
const maxWidgets = 1000;
const maxRow = 1_000_000;
const maxColumns = 256;

export function dashboardColumns(settings: DashboardSettings) {
  return settings.columns ?? 12;
}

function validColumns(value: unknown): value is number {
  return integer(value, 1) && value <= maxColumns;
}

function validChoice(value: unknown, choices: readonly string[]) {
  return value === undefined || choices.includes(value as string);
}

function checkSettings(
  settings: unknown,
): asserts settings is DashboardSettings {
  if (
    !record(settings) ||
    (settings.columns !== undefined && !validColumns(settings.columns)) ||
    (settings.float !== undefined && typeof settings.float !== 'boolean') ||
    (settings.gapFill !== undefined && !isGapFill(settings.gapFill)) ||
    !validChoice(settings.collision, [
      'auto',
      'push',
      'swap',
      'prevent',
      'reorder',
    ]) ||
    !validChoice(settings.compaction, ['vertical', 'none'])
  ) {
    throw new RangeError('Invalid dashboard settings');
  }
}

function checkList<T>(
  value: unknown,
  check: (entry: unknown) => entry is T,
  label: string,
): asserts value is readonly T[] | undefined {
  if (value !== undefined && (!Array.isArray(value) || !value.every(check))) {
    throw new TypeError(`Invalid dashboard ${label}`);
  }
}

function checkUnique(
  items: readonly { readonly id: string }[] | undefined,
  label: string,
) {
  if (items && new Set(items.map(({ id }) => id)).size !== items.length) {
    throw new RangeError(`Duplicate dashboard ${label} ID`);
  }
}

function validFilterOperator(value: Record<string, unknown>) {
  const { operator } = value;
  return (
    operator === undefined ||
    operator === 'eq' ||
    (operator === 'in' && Array.isArray(value.value)) ||
    (operator === 'between' &&
      Array.isArray(value.value) &&
      value.value.length === 2)
  );
}

function isFilter(value: unknown): value is DashboardFilter {
  return (
    record(value) &&
    string(value.id) &&
    string(value.field) &&
    Object.hasOwn(value, 'value') &&
    (value.source === undefined || string(value.source)) &&
    validFilterOperator(value)
  );
}

function checkFilters(value: unknown) {
  checkList(value, isFilter, 'filters');
  checkUnique(value, 'filter');
}

function checkDataBinding(data: unknown) {
  if (data === undefined) {
    return;
  }
  if (!record(data) || !string(data.source)) {
    throw new RangeError('Invalid widget data binding');
  }
  checkList(data.dimensions, string, 'dimensions');
  checkList(data.measures, string, 'measures');
  checkFilters(data.filters);
}

function checkWidget(value: unknown, registry?: DashboardRegistry) {
  if (!record(value) || !string(value.id) || !string(value.type)) {
    throw new TypeError('Expected a widget ID and type');
  }
  const definition = registry && requireDefinition(registry, value.type);
  checkConfig(value.config, definition);
  checkDataBinding(value.dataBinding);
  if (definition) {
    checkWidgetSpans(value, definition.minSize, definition.maxSize);
  }
  if (
    !integer(value.y) ||
    !integer(value.height, 1) ||
    value.y + value.height > maxRow
  ) {
    throw new RangeError('Dashboard widget exceeds the row limit');
  }
}

function checkWidgetSpans(
  widget: Record<string, unknown>,
  min?: { width: number; height: number },
  max?: { width: number; height: number },
) {
  for (const axis of ['width', 'height'] as const) {
    const size = widget[axis];
    if (!integer(size, min?.[axis] ?? 1) || size > (max?.[axis] ?? Infinity)) {
      throw new RangeError(
        'Dashboard widget is outside its registered size limits',
      );
    }
  }
}

function isSection(value: unknown): value is { id: string; title: string } {
  return (
    record(value) &&
    string(value.id) &&
    string(value.title) &&
    (value.collapsed === undefined || typeof value.collapsed === 'boolean')
  );
}

function isBreakpoint(value: unknown): value is DashboardBreakpointLayout {
  return (
    record(value) &&
    string(value.id) &&
    validColumns(value.columns) &&
    Array.isArray(value.items) &&
    value.items.length <= maxWidgets
  );
}

export function sectionWidgets(
  document: DashboardDocument,
  sectionId?: string,
) {
  return document.widgets.filter((widget) => widget.sectionId === sectionId);
}

/** Resolve one section's stored viewport geometry without changing widget identity. */
export function dashboardWidgets(
  document: DashboardDocument,
  options: { sectionId?: string; breakpoint?: string } = {},
): readonly DashboardModelWidget[] {
  const section = sectionWidgets(document, options.sectionId);
  const items = document.breakpointLayouts?.find(
    ({ id }) => id === options.breakpoint,
  )?.items;
  if (!items) {
    return section;
  }
  const byId = new Map(items.map((item) => [item.id, item]));
  return section.map((widget) => {
    const layout = byId.get(widget.id);
    return layout
      ? {
          ...widget,
          x: layout.x,
          y: layout.y,
          width: layout.width,
          height: layout.height,
          pinnedAxis: layout.pinnedAxis,
        }
      : widget;
  });
}

function checkGroupLayouts(
  document: DashboardDocument,
  breakpoint?: DashboardBreakpointLayout,
  registry?: DashboardRegistry,
) {
  const sectionIds = [
    undefined,
    ...(document.sections ?? []).map(({ id }) => id),
  ];
  for (const sectionId of sectionIds) {
    const widgets = dashboardWidgets(document, {
      sectionId,
      breakpoint: breakpoint?.id,
    });
    for (const widget of widgets) {
      const definition = registry?.get(widget.type);
      if (definition) {
        checkWidgetSpans({ ...widget }, definition.minSize, definition.maxSize);
      }
    }
    if (
      !isDashboardLayout(
        widgets,
        breakpoint?.columns ?? dashboardColumns(document.settings),
      ) ||
      widgets.some(({ y, height }) => y + height > maxRow)
    ) {
      throw new RangeError('Invalid dashboard widget geometry');
    }
  }
}

function checkBreakpointLayouts(
  document: DashboardDocument,
  widgets: ReadonlySet<string>,
  registry?: DashboardRegistry,
) {
  for (const breakpoint of document.breakpointLayouts ?? []) {
    const seen = new Set<string>();
    for (const item of breakpoint.items) {
      if (!item || !widgets.has(item.id) || seen.has(item.id)) {
        throw new RangeError('Invalid dashboard breakpoint widget reference');
      }
      seen.add(item.id);
    }
    checkGroupLayouts(document, breakpoint, registry);
  }
}

function isDocumentShape(value: unknown): value is DashboardDocument {
  return (
    record(value) &&
    value.schemaVersion === 1 &&
    string(value.id) &&
    integer(value.revision) &&
    Array.isArray(value.widgets) &&
    value.widgets.length <= maxWidgets
  );
}

function checkDocument(
  value: unknown,
  registry: DashboardRegistry | undefined,
  depth: number,
) {
  if (!isDocumentShape(value) || depth >= maxDepth) {
    throw new RangeError('Invalid or unsupported dashboard document');
  }
  checkSettings(value.settings);
  checkList(value.sections, isSection, 'sections');
  checkUnique(value.sections, 'section');
  checkFilters(value.filters);
  checkList(value.breakpointLayouts, isBreakpoint, 'breakpoints');
  checkUnique(value.breakpointLayouts, 'breakpoint');
  const sections = new Set(value.sections?.map(({ id }) => id));
  for (const widget of value.widgets) {
    checkWidget(widget, registry);
    if (widget.sectionId !== undefined && !sections.has(widget.sectionId)) {
      throw new RangeError('Unknown dashboard section');
    }
    if (widget.dashboard !== undefined) {
      checkDocument(widget.dashboard, registry, depth + 1);
    }
  }
  checkUnique(value.widgets, 'widget');
  checkGroupLayouts(value);
  checkBreakpointLayouts(
    value,
    new Set(value.widgets.map(({ id }) => id)),
    registry,
  );
}

function applyRegistryCapabilities(
  document: DashboardDocument,
  registry: DashboardRegistry,
): DashboardDocument {
  const widgets = document.widgets.map((widget) => {
    const lockedSize =
      registry.get(widget.type)?.capabilities?.resize === false;
    const dashboard =
      widget.dashboard && applyRegistryCapabilities(widget.dashboard, registry);
    if (!lockedSize && !dashboard) {
      return widget;
    }
    return Object.freeze({
      ...widget,
      ...(lockedSize && { noResize: true }),
      ...(dashboard && { dashboard }),
    });
  });
  return Object.freeze({ ...document, widgets: Object.freeze(widgets) });
}

/** Validate, detach and freeze a versioned dashboard from a caller or transport. */
export function validateDashboard(
  value: unknown,
  registry?: DashboardRegistry,
): DashboardDocument {
  const document = copyJson(value);
  checkDocument(document, registry, 0);
  const valid = document as unknown as DashboardDocument;
  return registry ? applyRegistryCapabilities(valid, registry) : valid;
}

export function parseDashboard(
  text: string,
  registry?: DashboardRegistry,
): DashboardDocument {
  return validateDashboard(JSON.parse(text), registry);
}

function checkExport(document: DashboardDocument, registry: DashboardRegistry) {
  for (const widget of document.widgets) {
    if (registry.get(widget.type)?.capabilities?.export === false) {
      throw new RangeError(`Widget "${widget.id}" cannot be exported`);
    }
    if (widget.dashboard) {
      checkExport(widget.dashboard, registry);
    }
  }
}

export function serializeDashboard(
  document: DashboardDocument,
  registry?: DashboardRegistry,
) {
  const valid = validateDashboard(document, registry);
  if (registry) {
    checkExport(valid, registry);
  }
  return JSON.stringify(valid, null, 2);
}

export function instantiateDashboardTemplate(
  template: DashboardTemplate,
  id: string,
  registry?: DashboardRegistry,
): DashboardDocument {
  return validateDashboard({ ...template.document, id, revision: 0 }, registry);
}

/** Effective filters for a data source, preserving both dashboard and widget conditions. */
export function dashboardWidgetFilters(
  document: DashboardDocument,
  widget: DashboardModelWidget,
): readonly DashboardFilter[] {
  const binding: DashboardDataBinding | undefined = widget.dataBinding;
  return [
    ...(document.filters ?? []).filter(
      ({ source }) => !source || source === binding?.source,
    ),
    ...(binding?.filters ?? []).filter(
      ({ source }) => !source || source === binding?.source,
    ),
  ];
}

export function widgetGeometry(widget: DashboardWidget): DashboardWidget {
  const { id, x, y, width, height, pinnedAxis } = widget;
  return { id, x, y, width, height, ...(pinnedAxis && { pinnedAxis }) };
}
