# Build an editable reporting dashboard

Use `DashboardBuilder` to let users add, configure, replace and arrange reports. Install `@revolist/ui` and `preact` for this TSX example. If your application already has a card editor and only needs positions and resize handles, keep using [WidgetGrid](../README.md#build-a-reporting-dashboard).

```tsx
import '@revolist/ui/styles.css';
import { createDashboard, createDashboardRegistry } from '@revolist/ui/native';
import { DashboardBuilder } from '@revolist/ui/preact';

const registry = createDashboardRegistry([
  {
    type: 'metric',
    title: 'Metric',
    defaultSize: { width: 4, height: 3 },
    defaultConfig: { title: 'Revenue', precision: '0' },
  },
  {
    type: 'note',
    title: 'Note',
    defaultSize: { width: 4, height: 3 },
    defaultConfig: { text: 'Write a note' },
  },
]);

const dashboard = createDashboard(
  { schemaVersion: 1, id: 'finance', revision: 0, settings: {}, widgets: [] },
  registry,
);

dashboard.dispatch({ action: 'add', type: 'metric', id: 'report-1' });

export function Reports({ revenue }: { revenue: number }) {
  return (
    <DashboardBuilder
      dashboard={dashboard}
      registry={registry}
      widgets={{
        metric: {
          fields: [
            {
              key: 'precision',
              kind: 'select',
              label: 'Decimal places',
              choices: [
                { value: '0', label: 'Whole dollars' },
                { value: '2', label: 'Include cents' },
              ],
            },
          ],
          render: ({ widget }) => (
            <strong>
              {new Intl.NumberFormat('en', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: widget.config.precision === '2' ? 2 : 0,
                maximumFractionDigits: widget.config.precision === '2' ? 2 : 0,
              }).format(revenue)}
            </strong>
          ),
        },
        note: {
          fields: [{ key: 'text', label: 'Note', kind: 'text' }],
          render: ({ widget }) => <p>{String(widget.config.text ?? '')}</p>,
        },
      }}
    />
  );
}
```

Create one store per workspace and keep it stable between renders. This example formats the value supplied by the app. Open Edit, replace the metric with a note, then undo. The slot keeps the ID `report-1` throughout.

## Choose a layout policy

The low-level controller and the document settings share the `collision` policy. Keep `auto` for existing behavior. Use `prevent` to protect occupied destinations, `push` to displace neighbors, `swap` to exchange compatible positions or `reorder` for reading order. Explicit `compaction` takes precedence over `float`. Set it to `none` for intentional gaps or `vertical` to pack upward. Gap filling controls how cards stretch into empty tracks.

Use `canPlaceDashboardWidget` to test an exact rectangle and `dashboard.canPlace` to try an add command. For custom geometry rules, pass pure `constraints` to the low-level grid. `dashboardAspectRatio` measures spans in tracks, so a square in grid units can still be wider than it is tall in pixels. Set `resizeHandles` on a widget to limit the handles you render. During gap filling the grid restricts resizing to the lower corner.

Consume the grid's `announce` callback to localize position, size, blocked moves and displaced widget names in a live region. Keep a keyboard-accessible add action alongside palette dragging.

## Replace and configure reports

Keep configuration, data binding and slot identity separate. Registry definitions own size bounds, defaults, capabilities and validation. Render functions, settings controls and live data stay in the application. Use `validateConfig` for domain rules and `migrateConfig` to map settings and compatible bindings when changing types.

```ts
if (dashboard.canReplace('report-1', 'note')) {
  dashboard.transaction([
    { action: 'replace', id: 'report-1', type: 'note' },
    { action: 'configure', id: 'report-1', config: { text: 'Preliminary' } },
  ]);
}
```

A transaction commits the final valid document in one history step. For a replacement with different size requirements, preview the command with `previewDashboardReplacement` before opting into `resize: true`. Reject or remap incompatible fields before applying. Use a custom `settings` renderer for a field chooser, formula editor or data provider selector.

Use `dataSources` for the available fields and filter choices. In a report renderer, call `dashboardWidgetFilters(document, widget)` and apply the resulting conditions to your query. The host resolves data source IDs, enforces permissions and supplies actual rows. Never put credentials or executable callbacks in the document.

## Share layouts across views

A widget belongs to the overview or a named section. Each section has its own coordinates. Store breakpoint overrides by widget ID and read them with `dashboardWidgets`. The `nested` command attaches another document to a widget. A host renderer can render that document as a child dashboard.

For a move across dashboards, call `transferDashboardWidget` with both documents and the widget ID. Persist the returned pair in a single backend transaction before publishing the two results. Two separate HTTP saves cannot guarantee an atomic transfer.

## Save and recover changes

```ts
import {
  createDashboardSync,
  createLocalDashboardPersistence,
} from '@revolist/ui/native';

const storage = createLocalDashboardPersistence(localStorage);
const sync = createDashboardSync(dashboard, storage);
await sync.load();
// After the user edits the dashboard:
await sync.save();
// When the workspace closes:
sync.dispose();
```

Use a per-account storage prefix on shared devices. The local adapter keeps 20 versions by default. Web Locks serialize cooperating writers where available. Without Web Locks, supply a lock implementation or use a server for concurrent editing.

- The REST adapter loads with GET, saves with a conditional PUT and reads history from `/:id/versions`. The server must honor preconditions and return the saved document with its updated revision.
- The Supabase adapter uses PostgREST rows with a unique `id`, a numeric `revision` and a JSON `document`. Enforce ownership and write permissions on the server. To offer history, archive versions in a separate table and pass its name as `versionsTable`.
- Supply a remote subscription callback to deliver server changes. Surface conflicts to the user before calling `resolveConflict` with `local` or `remote`. This is revision-based collaboration. Concurrent changes to the same document require a choice.
- Use `versions()` and `recover(revision)` for previously saved versions. Use undo and redo for local edits.

For file exchange, use `serializeDashboard(document, registry)` and `parseDashboard(text, registry)`. These operations use a versioned document. The original widget grid demo's layout array has no widget registry or board settings. Map it to a document explicitly before importing.

## Preview a generated dashboard

Pass a host-provided generator, prompt, source descriptors and registry to `generateDashboard`. The generator receives registered widget metadata and can call your model through your application backend. It must return a document object. The helper validates the proposal before returning it. Render the proposal in a separate preview store and apply it only after review. Keep the existing document ID and revision when restoring into an open workspace. A cancelled or invalid generation must leave the active dashboard untouched.

## Mount in another framework

Import `mountDashboardBuilder` from `@revolist/ui/preact` and pass an empty element and the same props as the TSX example. Call `update(nextProps)` with the full props on host changes and `destroy()` on teardown. The mount owns the element's contents and uses Preact renderers. For widgets authored in your framework's own slots, use the [framework examples](../examples/widget-grid/) with the headless store.

## Export the visible report

The [financial dashboard example](../src/dashboard/builder/financial-dashboard.tsx) uses a shared reporting period, a metric, a chart and a locally aggregated table. The [download handlers](../src/dashboard/builder/export-dashboard.ts) load capture and file writers on demand. To reuse these handlers in your app, install `html-to-image`, `jspdf` and `pptxgenjs`.

The native `exportDashboard` helper accepts a capture function and a page writer. It limits image size, paginates tall captures and filters elements marked `data-rv-export="false"` or `data-rv-export-ignore`. The capture implementation must honor the filter. Apply authorization before rendering any data.

The example embeds PNG snapshots of the visible grid in a PDF or a PowerPoint deck. Only the displayed section and visible parts of scrollable reports are captured. Use document serialization for editable dashboards and a data export for complete tables.

## Add host-backed tools

Use the builder's `toolbar` render prop to place `DashboardGeneration` and `DashboardTransfer` from `@revolist/ui/preact` next to your own actions. Only offer these actions when the user has permission to edit.

- Pass the current `document`, `registry`, `sources`, `generate` and `onApprove` to `DashboardGeneration`. The control supports cancellation and a custom `renderPreview`. In `onApprove(proposal, base)`, verify the current version still matches the reviewed base before calling `dashboard.restore(proposal)`.
- Pass the current `document`, `registry`, destination `targets`, `loadTarget` and `onTransfer` to `DashboardTransfer`. In `onTransfer`, check both revisions in `expected` and write the proposed `source` and `target` together. Refresh the stores with the committed server versions.

To compare layout costs on your own machine, run `node scripts/benchmark-dashboard.mjs` from the repository root. The script measures arrangement and resizing in memory, excluding browser layout, drawing and application data work.
