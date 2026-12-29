import {
  ActionBar,
  BackupHistory,
  Button,
  Dialog,
  FileTree,
  HistoryReview,
  IconToolbar,
  Menu,
  MenuItem,
  ResizeHandle,
  Toolbar,
  Trace,
} from '@revolist/ui/preact';
import {
  backupLabels,
  demoBackups,
  historyLabels,
} from '../history-and-actions';
import { assistant } from './data-assistant';
import { type Demo, choice, number, text, toggle } from './model';

const versions = [
  {
    id: 'v2',
    title: 'Revised forecast',
    dateLabel: 'Nov 20',
    cells: [{ id: 'cell', address: 'B2', value: '120' }],
  },
  {
    id: 'v1',
    title: 'Initial forecast',
    dateLabel: 'Nov 19',
    cells: [{ id: 'cell', address: 'B2', value: '100' }],
  },
];

const zoomIn =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><circle cx="7" cy="7" r="4"/><path d="m10 10 4 4M5 7h4M7 5v4"/></svg>';
const zoomOut =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><circle cx="7" cy="7" r="4"/><path d="m10 10 4 4M5 7h4"/></svg>';

export const workflows: Record<string, Demo> = {
  dialog: {
    title: 'Archive a project',
    detail: 'Open the dialog to review and confirm the archive.',
    fields: [
      toggle('open', 'Open dialog', false),
      text('title', 'Dialog title', 'Archive this project?'),
      toggle('draggable', 'Draggable', false),
    ],
    trigger: (p, set) => (
      <Button onClick={() => set({ open: true })}>
        {p.archived ? 'Review archive dialog' : 'Archive project…'}
      </Button>
    ),
    render: (p, set) => (
      <Dialog
        open={p.open}
        title={p.title}
        closeLabel="Close"
        draggable={p.draggable}
        onClose={() => set({ open: false })}
        footer={
          <Button
            variant="primary"
            onClick={() => set({ open: false, archived: true })}
          >
            Archive project
          </Button>
        }
      >
        The project will be available from the archive.
      </Dialog>
    ),
    workspace: (p) =>
      p.archived ? 'Project archived' : 'Forecast project · Active',
  },
  'action-bar': {
    title: 'Bulk file actions',
    detail: 'Apply an action to the current file selection.',
    fields: [
      number('count', 'Selected files', 3, 0, 20),
      text('action', 'Action label', 'Archive'),
    ],
    render: (p, set) => (
      <ActionBar
        label="File actions"
        count={p.count}
        selectionLabel={`${p.count} selected`}
        actions={[{ id: 'archive', label: p.action }]}
        positioning={{ mode: 'inline' }}
        closeLabel="Clear selection"
        onOpenChange={() => set({ count: 0 })}
        onAction={() =>
          set({ count: 0, lastAction: `${p.action}: ${p.count} files` })
        }
      />
    ),
    workspace: (p) =>
      p.lastAction ?? 'Select a file count to show the action bar.',
  },
  'icon-toolbar': {
    title: 'Canvas zoom',
    detail: 'Use the toolbar to adjust the preview zoom.',
    fields: [
      number('zoom', 'Zoom', 100, 50, 150),
      toggle('disabled', 'Disable zoom controls', false),
    ],
    render: (p, set) => (
      <IconToolbar
        label="Canvas zoom"
        actions={[
          {
            id: 'out',
            label: 'Zoom out',
            icon: zoomOut,
            disabled: p.disabled || p.zoom <= 50,
          },
          {
            id: 'in',
            label: 'Zoom in',
            icon: zoomIn,
            disabled: p.disabled || p.zoom >= 150,
          },
        ]}
        onAction={(action) => {
          const delta = action === 'in' ? 10 : -10;
          set({ zoom: Math.min(150, Math.max(50, p.zoom + delta)) });
        }}
      />
    ),
    workspace: (p) => `Zoom ${p.zoom}%`,
  },
  menu: {
    title: 'Report commands',
    detail: 'Choose a command from this keyboard-navigable menu.',
    fields: [
      text('label', 'Menu label', 'Report actions'),
      toggle('canExport', 'Enable export', true),
    ],
    render: (p, set) => (
      <Menu label={p.label}>
        <MenuItem onClick={() => set({ action: 'Report duplicated' })}>
          Duplicate
        </MenuItem>
        <MenuItem
          disabled={!p.canExport}
          onClick={() => set({ action: 'Export requested' })}
        >
          Export
        </MenuItem>
      </Menu>
    ),
    workspace: (p) => p.action ?? 'Choose an action',
  },
  toolbar: {
    title: 'Document toolbar',
    detail: 'Try the document commands.',
    fields: [
      text('label', 'Toolbar label', 'Document actions'),
      text('document', 'Document name', 'Forecast'),
      toggle('showReset', 'Include Reset', true),
    ],
    render: (p, set) => (
      <Toolbar label={p.label}>
        <Button onClick={() => set({ action: `${p.document} saved` })}>
          Save
        </Button>
        {p.showReset && (
          <Button
            onClick={() =>
              set({ document: 'Untitled', action: 'Document reset' })
            }
          >
            Reset
          </Button>
        )}
      </Toolbar>
    ),
    workspace: (p) => p.action ?? p.document,
  },
  'resize-handle': {
    title: 'Resize a panel',
    detail: 'Drag the divider or use the arrow keys to adjust its width.',
    fields: [
      number('value', 'Panel width', 170, 80, 260),
      choice('direction', 'Direction', ['ltr', 'rtl'], 'ltr'),
    ],
    render: (p, set) => (
      <ResizeHandle
        label="Panel width"
        value={p.value}
        min={80}
        max={260}
        direction={p.direction}
        onChange={(value) => set({ value })}
      />
    ),
    workspace: (p) => (
      <div
        style={{
          width: p.value,
          maxWidth: '100%',
          padding: 8,
          border: '1px solid var(--rv-ui-border)',
        }}
      >
        Panel · {p.value}px
      </div>
    ),
  },
  trace: {
    title: 'Import trace',
    detail: 'Expand a step to inspect details from the import.',
    fields: [
      text('title', 'Step title', 'Validate file'),
      text('details', 'Step details', 'Matched all 12 required columns.'),
      choice('status', 'Status', ['Complete', 'Running', 'Failed'], 'Complete'),
    ],
    render: (p) => (
      <Trace
        label="Import trace"
        steps={[
          {
            id: 'validate',
            title: p.title,
            status: p.status,
            details: p.details,
          },
        ]}
      />
    ),
  },
  'backup-history': {
    title: 'Project backups',
    detail: 'Scrub through snapshots, preview one or request a restore.',
    fields: [
      number('count', 'Snapshot count', 3, 1, 5),
      toggle('readOnly', 'Read only', false),
    ],
    render: (p, set) => (
      <BackupHistory
        label="Project backups"
        snapshots={demoBackups.slice(-p.count)}
        labels={backupLabels}
        onPreview={(id) => set({ action: `Previewing snapshot ${id}` })}
        onRestore={
          p.readOnly
            ? undefined
            : (id) => set({ action: `Restored snapshot ${id}` })
        }
      />
    ),
    workspace: (p) => p.action,
  },
  'history-review': {
    title: 'Forecast versions',
    detail: 'Inspect the changes between saved forecasts.',
    fields: [
      toggle('showVersions', 'Show versions', true),
      toggle('compare', 'Show comparison controls', true),
    ],
    render: (p, set) => (
      <HistoryReview
        label="Forecast versions"
        versions={versions}
        labels={historyLabels}
        showVersions={p.showVersions}
        showComparisonControls={p.compare}
        onRestore={(id) =>
          set({
            restored: versions.find((version) => version.id === id)?.title,
          })
        }
      />
    ),
    workspace: (p) => p.restored && `Restored ${p.restored}`,
  },
  'file-tree': {
    title: 'Changed files',
    detail: 'Expand a folder and select a changed file.',
    fields: [
      text('filename', 'File name', 'forecast.csv'),
      choice('status', 'Change', ['added', 'modified', 'deleted'], 'modified'),
    ],
    render: (p, set) => (
      <FileTree
        label="Changed files"
        value={p.path ?? ''}
        onValueChange={(path) => set({ path })}
        nodes={[
          {
            type: 'folder',
            name: 'Reports',
            path: 'Reports',
            children: [
              {
                type: 'file',
                name: p.filename,
                path: `Reports/${p.filename}`,
                status: p.status,
              },
            ],
          },
          {
            type: 'file',
            name: 'README.md',
            path: 'README.md',
            status: 'added',
          },
        ]}
      />
    ),
    workspace: (p) => p.path,
  },
  ...assistant,
};
