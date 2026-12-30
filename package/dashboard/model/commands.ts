import { validateDashboard } from './document';
import { editGeometry, getWidget, updateWidget } from './geometry';
import { requireDefinition } from './registry';
import type {
  DashboardCommand,
  DashboardDocument,
  DashboardRegistry,
} from './types';
import {
  addWidget,
  applyLayout,
  duplicateWidget,
  removeWidget,
  replaceWidget,
  sendWidget,
  transferWidget,
  type DashboardTransfer,
} from './widgets';

function requireRegistry(registry?: DashboardRegistry) {
  if (!registry) {
    throw new RangeError('This command requires a dashboard registry');
  }
  return registry;
}

function applyWidgetCommand(
  document: DashboardDocument,
  command:
    | Extract<
        DashboardCommand,
        {
          action:
            | 'add'
            | 'duplicate'
            | 'replace'
            | 'sendToSection'
            | 'configure'
            | 'lock'
            | 'nested';
        }
      >
    | { action: 'remove' | 'resetWidget'; id: string },
  registry?: DashboardRegistry,
): DashboardDocument {
  switch (command.action) {
    case 'add':
      return addWidget(document, command, requireRegistry(registry));
    case 'remove':
      return removeWidget(document, command.id);
    case 'duplicate':
      return duplicateWidget(document, command, registry);
    case 'sendToSection':
      return sendWidget(document, command);
    case 'replace':
      return replaceWidget(document, command, requireRegistry(registry));
    case 'configure': {
      const current = getWidget(document, command.id);
      const binding = command.dataBinding;
      return updateWidget(document, command.id, {
        config: command.config,
        dataBinding:
          binding === undefined ? current.dataBinding : (binding ?? undefined),
      });
    }
    case 'resetWidget': {
      const { type } = getWidget(document, command.id);
      const definition = requireDefinition(requireRegistry(registry), type);
      return updateWidget(document, command.id, {
        config: definition.defaultConfig ?? {},
      });
    }
    case 'lock':
      return updateWidget(document, command.id, { locked: command.locked });
    case 'nested':
      return updateWidget(document, command.id, {
        dashboard: command.dashboard,
      });
  }
}

function applyCommand(
  document: DashboardDocument,
  command: DashboardCommand,
  registry?: DashboardRegistry,
): DashboardDocument {
  switch (command.action) {
    case 'add':
    case 'remove':
    case 'duplicate':
    case 'sendToSection':
    case 'replace':
    case 'configure':
    case 'resetWidget':
    case 'lock':
    case 'nested':
      return applyWidgetCommand(document, command, registry);
    case 'layout':
      return applyLayout(document, command, registry);
    case 'settings':
      return {
        ...document,
        settings: { ...document.settings, ...command.settings },
      };
    case 'filters':
      return { ...document, filters: command.filters };
    case 'sections':
      return { ...document, sections: command.sections };
    default:
      return editGeometry(document, command);
  }
}

/** Validate the final state before exposing any of the edits to the caller. */
export function applyDashboardCommands(
  document: DashboardDocument,
  commands: readonly DashboardCommand[],
  registry?: DashboardRegistry,
): DashboardDocument {
  let next = validateDashboard(document, registry);
  for (const command of commands) {
    next = applyCommand(next, command, registry);
  }
  return validateDashboard(next, registry);
}

export function previewDashboardReplacement(
  document: DashboardDocument,
  registry: DashboardRegistry,
  command: Extract<DashboardCommand, { action: 'replace' }>,
) {
  return applyDashboardCommands(document, [command], registry);
}

export function transferDashboardWidget(
  source: DashboardDocument,
  target: DashboardDocument,
  options: DashboardTransfer,
  registry?: DashboardRegistry,
): { source: DashboardDocument; target: DashboardDocument } {
  const validSource = validateDashboard(source, registry);
  const validTarget = validateDashboard(target, registry);
  const next = transferWidget(validSource, validTarget, options);
  return {
    source: validateDashboard(next.source, registry),
    target: validateDashboard(next.target, registry),
  };
}
