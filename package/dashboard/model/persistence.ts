import { validateDashboard } from './document';
import { sameDashboardContents } from './store';
import type { DashboardDocument } from './types';

export interface DashboardSaveOptions {
  /** null means create only. An existing document must match the supplied revision. */
  expectedRevision: number | null;
  signal?: AbortSignal;
}

export interface DashboardPersistence {
  load(
    id: string,
    signal?: AbortSignal,
  ): Promise<DashboardDocument | undefined>;
  save(
    document: DashboardDocument,
    options: DashboardSaveOptions,
  ): Promise<DashboardDocument>;
  versions?(
    id: string,
    signal?: AbortSignal,
  ): Promise<readonly DashboardDocument[]>;
  /** Call after a remote write, passing the updated value when already available. */
  subscribe?(
    id: string,
    listener: (document?: DashboardDocument) => void,
  ): () => void;
}

export class DashboardRevisionConflict extends Error {
  constructor(public readonly id: string) {
    super(`Dashboard "${id}" changed since it was loaded`);
    this.name = 'DashboardRevisionConflict';
  }
}

export function persistedDashboard(value: unknown, id: string) {
  const valid = validateDashboard(value);
  if (valid.id !== id) {
    throw new RangeError('Persistence returned a different dashboard');
  }
  return valid;
}

export function nextRevision(expectedRevision: number | null) {
  const next = (expectedRevision ?? 0) + 1;
  if (!Number.isSafeInteger(next) || next < 1) {
    throw new RangeError('Invalid dashboard revision');
  }
  return next;
}

export function confirmSave(
  value: unknown,
  id: string,
  expectedRevision: number | null,
) {
  const saved = persistedDashboard(value, id);
  if (saved.revision < nextRevision(expectedRevision)) {
    throw new RangeError('Persistence did not advance the dashboard revision');
  }
  return saved;
}

export function matchesRemoteContents(
  remote: DashboardDocument | undefined,
  local: DashboardDocument,
): remote is DashboardDocument {
  return (
    !!remote &&
    remote.revision >= local.revision &&
    sameDashboardContents(local, remote)
  );
}

export function remoteRefresh(
  remote: DashboardDocument | undefined,
  baseline: DashboardDocument | undefined,
  local: DashboardDocument,
  dirty: boolean,
  unknownBaseline: boolean,
) {
  if (unknownBaseline) {
    return matchesRemoteContents(remote, local) ? 'accept' : 'conflict';
  }
  if (remote && baseline && remote.revision < baseline.revision) {
    return 'stale';
  }
  if (remote?.revision === baseline?.revision) {
    return 'unchanged';
  }
  return dirty && !(remote && sameDashboardContents(local, remote))
    ? 'conflict'
    : 'accept';
}
