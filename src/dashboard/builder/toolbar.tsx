import { h } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button, ToolbarGroup } from '@revolist/ui/preact';
import { Select } from '@revolist/ui/select';
import { DashboardExportControls } from './export-controls';
import type { DashboardBuilderContext } from '../../../package/dashboard/builder';
import {
  createDashboardSync,
  createLocalDashboardPersistence,
  type DashboardDocument,
  type DashboardSync,
  type DashboardSyncStatus,
} from '../../../package/dashboard/model';

const messages = {
  idle: '',
  loading: 'Loading saved dashboard',
  dirty: 'Unsaved changes',
  saving: 'Saving dashboard',
  saved: 'Saved to this browser',
  conflict: 'The saved dashboard changed in another tab',
} as const;

function useConnection(dashboard: DashboardBuilderContext['dashboard']) {
  const sync = useRef<DashboardSync>();
  const [status, setStatus] = useState<DashboardSyncStatus>({ phase: 'idle' });
  useLayoutEffect(() => {
    try {
      const storage = createLocalDashboardPersistence(localStorage, {
        prefix: 'revolist:financial-reporting',
      });
      const connection = createDashboardSync(dashboard, storage, {
        onStatus: setStatus,
      });
      sync.current = connection;
      void connection.load();
      return () => {
        sync.current = undefined;
        connection.dispose();
      };
    } catch (error) {
      setStatus({ phase: 'error', error });
    }
  }, [dashboard]);
  return { sync, status, setStatus };
}

function useVersions(
  { sync, status, setStatus }: ReturnType<typeof useConnection>,
  revision: number,
) {
  const [versions, setVersions] = useState<readonly DashboardDocument[]>([]);

  useLayoutEffect(() => {
    const current = sync.current;
    if (!current || status.phase !== 'saved') {
      return;
    }
    void current
      .versions()
      .then((items) => {
        if (sync.current === current) {
          setVersions(items);
        }
      })
      .catch((error: unknown) => {
        if (sync.current === current) {
          setStatus({ phase: 'error', error });
        }
      });
  }, [status.phase, revision]);

  return versions;
}

function statusText(status: DashboardSyncStatus, message: string) {
  if (status.phase === 'error') {
    return status.error instanceof Error
      ? status.error.message
      : String(status.error);
  }
  return status.phase === 'conflict'
    ? messages.conflict
    : message || messages[status.phase];
}

function useSavedDashboard(dashboard: DashboardBuilderContext['dashboard']) {
  const connection = useConnection(dashboard);
  const { sync, status, setStatus } = connection;
  const versions = useVersions(connection, dashboard.getSnapshot().revision);
  const [feedback, setFeedback] = useState<{
    status: DashboardSyncStatus;
    message: string;
  }>();
  async function restore(revision?: number) {
    const current = sync.current;
    if (!current) {
      return;
    }
    try {
      const saved = await current.versions();
      const next =
        revision === undefined
          ? saved[0]
          : saved.find((item) => item.revision === revision);
      const restored = next && (await current.recover(next.revision));
      if (sync.current === current) {
        setFeedback({
          status: current.getStatus(),
          message: restored
            ? 'Restored saved dashboard'
            : 'No saved dashboard in this browser',
        });
      }
    } catch (error) {
      if (sync.current === current) {
        setStatus({ phase: 'error', error });
      }
    }
  }
  return {
    sync,
    status,
    versions,
    message: statusText(
      status,
      feedback?.status === status ? feedback.message : '',
    ),
    restore,
    save() {
      setFeedback(undefined);
      void sync.current?.save();
    },
  };
}

function ConflictActions({
  state,
  sync,
}: {
  state: DashboardSyncStatus;
  sync?: DashboardSync;
}) {
  if (state.phase !== 'conflict' || !sync) {
    return null;
  }
  return (
    <>
      <Button size="compact" onClick={() => void sync.resolveConflict('local')}>
        Save my version
      </Button>
      <Button
        size="compact"
        disabled={!state.remote}
        onClick={() => void sync.resolveConflict('remote')}
      >
        Use saved version
      </Button>
    </>
  );
}

export function FinancialDashboardToolbar({
  context,
}: {
  context: DashboardBuilderContext;
}) {
  const { dashboard } = context;
  const { status, versions, message, sync, save, restore } =
    useSavedDashboard(dashboard);
  const busy = status.phase === 'loading' || status.phase === 'saving';
  return (
    <ToolbarGroup label="Saved dashboard">
      <Button
        size="compact"
        disabled={busy || status.phase === 'conflict'}
        onClick={save}
      >
        Save dashboard
      </Button>
      <Button
        size="compact"
        disabled={busy || status.phase === 'conflict'}
        onClick={() => void restore()}
      >
        Restore dashboard
      </Button>
      {versions.length > 1 && (
        <Select
          aria-label="Saved versions"
          value=""
          onValueChange={(value) => value && void restore(Number(value))}
        >
          <option value="">Saved versions</option>
          {versions.map(({ revision }) => (
            <option key={revision} value={String(revision)}>
              Version {revision}
            </option>
          ))}
        </Select>
      )}
      <ConflictActions state={status} sync={sync.current} />
      {message && <span role="status">{message}</span>}
      <DashboardExportControls context={context} />
    </ToolbarGroup>
  );
}
