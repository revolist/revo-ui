import { addDashboardWidget } from '../layout';
import { dashboardColumns, sectionWidgets } from './document';
import {
  addToBreakpoints,
  checkSection,
  getWidget,
  updateLayout,
  updateWidget,
} from './geometry';
import { requireDefinition } from './registry';
import type {
  DashboardAdd,
  DashboardCommand,
  DashboardDocument,
  DashboardModelWidget,
  DashboardRegistry,
  DashboardWidgetDefinition,
} from './types';

function constraints(definition: DashboardWidgetDefinition) {
  return {
    minWidth: definition.minSize?.width,
    minHeight: definition.minSize?.height,
    maxWidth: definition.maxSize?.width,
    maxHeight: definition.maxSize?.height,
  };
}

function span(
  definition: DashboardWidgetDefinition,
  widget: Pick<DashboardModelWidget, 'width' | 'height'>,
) {
  const size = (axis: 'width' | 'height') =>
    Math.min(
      Math.max(widget[axis], definition.minSize?.[axis] ?? 1),
      definition.maxSize?.[axis] ?? Infinity,
    );
  return { width: size('width'), height: size('height') };
}

export function createRegisteredWidget(
  registry: DashboardRegistry,
  input: DashboardAdd,
): DashboardModelWidget {
  const definition = requireDefinition(registry, input.type);
  return {
    id: input.id,
    type: input.type,
    config: input.config ?? definition.defaultConfig ?? {},
    dataBinding: input.dataBinding,
    sectionId: input.sectionId,
    x: input.position?.x ?? 0,
    y: input.position?.y ?? 0,
    ...definition.defaultSize,
    ...constraints(definition),
    noResize: definition.capabilities?.resize === false || undefined,
  };
}

function appendWidget(
  document: DashboardDocument,
  widget: DashboardModelWidget,
  position?: Pick<DashboardModelWidget, 'x' | 'y'>,
): DashboardDocument {
  checkSection(document, widget.sectionId);
  if (document.widgets.some(({ id }) => id === widget.id)) {
    throw new RangeError(`Duplicate dashboard widget "${widget.id}"`);
  }
  const placed = position
    ? { ...widget, ...position }
    : addDashboardWidget(
        sectionWidgets(document, widget.sectionId),
        widget,
        dashboardColumns(document.settings),
      ).find(({ id }) => id === widget.id)!;
  return {
    ...document,
    widgets: [...document.widgets, placed],
    breakpointLayouts: addToBreakpoints(document, placed),
  };
}

export function addWidget(
  document: DashboardDocument,
  input: DashboardAdd,
  registry: DashboardRegistry,
) {
  return appendWidget(
    document,
    createRegisteredWidget(registry, input),
    input.position,
  );
}

export function removeWidget(
  document: DashboardDocument,
  id: string,
): DashboardDocument {
  getWidget(document, id);
  return {
    ...document,
    widgets: document.widgets.filter((item) => item.id !== id),
    breakpointLayouts: document.breakpointLayouts?.map((layout) => ({
      ...layout,
      items: layout.items.filter((item) => item.id !== id),
    })),
  };
}

type Replacement = Extract<DashboardCommand, { action: 'replace' }>;

function replacementSettings(
  before: DashboardModelWidget,
  definition: DashboardWidgetDefinition,
  command: Replacement,
) {
  const migrated = definition.migrateConfig?.(before);
  const binding =
    command.dataBinding !== undefined
      ? command.dataBinding
      : migrated?.dataBinding;
  return {
    ...constraints(definition),
    type: command.type,
    config:
      command.config ?? migrated?.config ?? definition.defaultConfig ?? {},
    dataBinding:
      binding === undefined ? before.dataBinding : (binding ?? undefined),
    noResize: definition.capabilities?.resize === false || undefined,
  };
}

export function replaceWidget(
  document: DashboardDocument,
  command: Extract<DashboardCommand, { action: 'replace' }>,
  registry: DashboardRegistry,
): DashboardDocument {
  const before = getWidget(document, command.id);
  if (before.dashboard) {
    throw new RangeError(
      'Remove the nested dashboard before replacing this widget',
    );
  }
  const definition = requireDefinition(registry, command.type);
  if (
    before.locked ||
    registry.get(before.type)?.capabilities?.replace === false
  ) {
    throw new RangeError('This widget cannot be replaced');
  }
  const { width, height } = span(definition, before);
  const resized = before.width !== width || before.height !== height;
  const canResize = command.resize && !before.noResize;
  if (resized && !canResize) {
    throw new RangeError('Replacement needs a different widget size');
  }
  const update = {
    ...replacementSettings(before, definition, command),
    width,
    height,
  };
  return {
    ...updateWidget(document, before.id, update),
    breakpointLayouts: document.breakpointLayouts?.map((layout) => ({
      ...layout,
      items: layout.items.map((item) =>
        item.id === before.id && canResize
          ? { ...item, ...span(definition, item) }
          : item,
      ),
    })),
  };
}

export function duplicateWidget(
  document: DashboardDocument,
  command: Extract<DashboardCommand, { action: 'duplicate' }>,
  registry?: DashboardRegistry,
) {
  const source = getWidget(document, command.id);
  if (registry?.get(source.type)?.capabilities?.duplicate === false) {
    throw new RangeError('This widget cannot be duplicated');
  }
  return appendWidget(document, {
    ...source,
    id: command.newId,
    locked: undefined,
  });
}

export function sendWidget(
  document: DashboardDocument,
  command: Extract<DashboardCommand, { action: 'sendToSection' }>,
) {
  const source = getWidget(document, command.id);
  if (source.sectionId === command.sectionId) {
    return document;
  }
  if (source.locked || source.noMove) {
    throw new RangeError('This widget cannot be moved');
  }
  return appendWidget(removeWidget(document, source.id), {
    ...source,
    sectionId: command.sectionId,
  });
}

export function applyLayout(
  document: DashboardDocument,
  command: Extract<DashboardCommand, { action: 'layout' }>,
  registry?: DashboardRegistry,
) {
  if (
    command.removeId &&
    getWidget(document, command.removeId).sectionId !== command.sectionId
  ) {
    throw new RangeError('Cannot remove a widget from another section');
  }
  let next = command.removeId
    ? removeWidget(document, command.removeId)
    : document;
  const { add, layout, sectionId } = command;
  if (add) {
    if (!registry) {
      throw new RangeError('A registry is required to add widgets');
    }
    const position = layout.find(({ id }) => id === add.id);
    if (!position || add.sectionId !== sectionId) {
      throw new RangeError(
        'Expected placement for the new widget in the active section',
      );
    }
    next = addWidget(
      next,
      {
        ...add,
        position: command.breakpoint
          ? undefined
          : { x: position.x, y: position.y },
      },
      registry,
    );
  }
  return updateLayout(next, {
    ...command,
    add: undefined,
    removeId: undefined,
  });
}

export interface DashboardTransfer {
  id: string;
  newId?: string;
  targetSectionId?: string;
}

/** Compute both boards together so callers can commit the pair atomically. */
export function transferWidget(
  source: DashboardDocument,
  target: DashboardDocument,
  options: DashboardTransfer,
) {
  if (source.id === target.id) {
    throw new RangeError('Expected two distinct dashboards');
  }
  const widget = getWidget(source, options.id);
  if (widget.locked || widget.noMove) {
    throw new RangeError('This widget cannot be moved');
  }
  return {
    source: removeWidget(source, widget.id),
    target: appendWidget(target, {
      ...widget,
      id: options.newId ?? widget.id,
      sectionId: options.targetSectionId,
    }),
  };
}
