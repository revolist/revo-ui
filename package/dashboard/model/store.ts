import { applyDashboardCommands } from './commands';
import { validateDashboard } from './document';
import { integer } from './json';
import type {
  DashboardAdd,
  DashboardCommand,
  DashboardDocument,
  DashboardRegistry,
} from './types';

export interface DashboardStoreOptions {
  historyLimit?: number;
}

export interface DashboardStore {
  readonly registry?: DashboardRegistry;
  getSnapshot(): DashboardDocument;
  subscribe(listener: (document: DashboardDocument) => void): () => void;
  dispatch(command: DashboardCommand): DashboardDocument;
  transaction(commands: readonly DashboardCommand[]): DashboardDocument;
  reset(document: DashboardDocument): DashboardDocument;
  /** Restore another version of this document in one undoable step. */
  restore(document: DashboardDocument): DashboardDocument;
  /** Accept a persisted revision while retaining local contents and history. */
  acknowledge(revision: number): DashboardDocument;
  canUndo(): boolean;
  canRedo(): boolean;
  undo(): DashboardDocument;
  redo(): DashboardDocument;
  canPlace(command: DashboardAdd): boolean;
  canReplace(id: string, type: string, resize?: boolean): boolean;
}

function equivalent(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return (
    aKeys.length === bKeys.length &&
    aKeys.every(
      (key) =>
        Object.hasOwn(b, key) &&
        equivalent(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
    )
  );
}

export function sameDashboardContents(
  a: DashboardDocument,
  b: DashboardDocument,
) {
  const { revision: _a, ...left } = a;
  const { revision: _b, ...right } = b;
  return equivalent(left, right);
}

function atRevision(document: DashboardDocument, revision: number) {
  return Object.freeze({ ...document, revision });
}

// Store commands share the same history and publication boundary.
// eslint-disable-next-line max-lines-per-function
export function createDashboard(
  input: DashboardDocument,
  registry?: DashboardRegistry,
  { historyLimit = 50 }: DashboardStoreOptions = {},
): DashboardStore {
  if (!integer(historyLimit)) {
    throw new RangeError('Expected a non-negative dashboard history limit');
  }
  let current = validateDashboard(input, registry);
  const past: DashboardDocument[] = [];
  const future: DashboardDocument[] = [];
  const listeners = new Set<(document: DashboardDocument) => void>();

  function publish(next: DashboardDocument) {
    current = next;
    for (const listener of [...listeners]) {
      listener(next);
    }
    return next;
  }

  function record(next: DashboardDocument) {
    if (sameDashboardContents(next, current)) {
      return current;
    }
    if (historyLimit) {
      past.push(current);
      if (past.length > historyLimit) {
        past.shift();
      }
    }
    future.length = 0;
    return publish(next);
  }

  function transaction(commands: readonly DashboardCommand[]) {
    return record(applyDashboardCommands(current, commands, registry));
  }

  function supports(command: DashboardCommand) {
    try {
      applyDashboardCommands(current, [command], registry);
      return true;
    } catch {
      return false;
    }
  }

  return {
    registry,
    getSnapshot: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch: (command) => transaction([command]),
    transaction,
    reset(document) {
      const next = validateDashboard(document, registry);
      past.length = 0;
      future.length = 0;
      return publish(next);
    },
    restore(document) {
      const next = validateDashboard(document, registry);
      if (next.id !== current.id) {
        throw new RangeError('Cannot restore a different dashboard');
      }
      return record(atRevision(next, current.revision));
    },
    acknowledge(revision) {
      if (!integer(revision, current.revision)) {
        throw new RangeError('Dashboard revision cannot go backwards');
      }
      return revision === current.revision
        ? current
        : publish(atRevision(current, revision));
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    undo() {
      const next = past.pop();
      if (!next) {
        return current;
      }
      future.push(current);
      return publish(atRevision(next, current.revision));
    },
    redo() {
      const next = future.pop();
      if (!next) {
        return current;
      }
      past.push(current);
      return publish(atRevision(next, current.revision));
    },
    canPlace: supports,
    canReplace(id, type, resize) {
      return supports({ action: 'replace', id, type, resize });
    },
  };
}
