import { h } from 'preact';
import { ApiCodeExample } from '../api-disclosure';

const custom = `import {
  arrangeDashboard, editDashboardWidget,
  type DashboardWidget,
} from '@revolist/ui/native';

type ReportTile = DashboardWidget & { report: string };
let tiles: readonly ReportTile[] = [
  { id: 'net', report: 'income', x: 0, y: 0, width: 4, height: 3,
    noResize: true },
  { id: 'cash', report: 'cash-flow', x: 4, y: 0, width: 8, height: 4 },
];

// A button or inspector can request a change without a pointer event.
tiles = editDashboardWidget(tiles, 'cash', {
  action: 'resize', width: 6, height: 3,
});
tiles = arrangeDashboard(tiles);`;

import React from '../../examples/widget-grid/react.tsx?raw';
import Vue from '../../examples/widget-grid/vue.ts?raw';
import Angular from '../../examples/widget-grid/angular.ts?raw';
import SvelteGrid from '../../examples/widget-grid/ReportGrid.svelte?raw';
import SvelteReports from '../../examples/widget-grid/Reports.svelte?raw';
const bindings = {
  React,
  Vue,
  Angular,
  'Svelte · ReportGrid.svelte': SvelteGrid,
  'Svelte · Reports.svelte': SvelteReports,
};

export function DashboardIntegrations() {
  return (
    <>
      <h4>Custom reports and layout commands</h4>
      <p>
        Render the chart, grid or report for each tile in your application.
        Extend <code>DashboardWidget</code> with your own fields. They remain
        typed in the palette and change callback. Use{' '}
        <code>editDashboardWidget</code> for absolute move or resize commands.
        It returns the original array when a lock prevents the edit. Use{' '}
        <code>arrangeDashboard</code> to fill gaps across columns, or{' '}
        <code>compactDashboard</code> to keep columns in place.
      </p>
      <ApiCodeExample
        title="Dashboard layout commands"
        label="Custom layouts · TypeScript"
        code={custom}
      />
      <FrameworkSlots />
      <h4>Layout persistence and themes</h4>
      <p>
        Store widget geometry separately from report data. Validate saved
        geometry with <code>isDashboardLayout</code> and check the widget IDs
        before restoring the layout. The gallery demonstrates JSON import and
        export under Layouts.
      </p>
      <p>
        Set <code>data-rv-card</code> on any widget to use the Revo UI surface,
        text and border tokens. To customize just the dashboard, set
        <code> --rv-dashboard-surface</code>,{' '}
        <code>--rv-dashboard-foreground</code>,
        <code> --rv-dashboard-border</code>, <code>--rv-dashboard-radius</code>{' '}
        or
        <code> --rv-dashboard-shadow</code> on its container.
      </p>
    </>
  );
}

function FrameworkSlots() {
  return (
    <>
      {' '}
      <h4>Independent widgets in each framework</h4>
      <p>
        Create one <code>createWidgetGrid()</code> instance per grid. Render
        each keyed card with <code>bindings(item)</code>, then call{' '}
        <code>attach</code>
        after the framework commits its DOM. Return the cleanup function from
        the framework effect. Keep the same item objects or pass a stable key
        selector when recreating records. These examples use unique titles.
      </p>
      <p>
        Use a React render prop, Vue scoped slot, Angular template or Svelte
        snippet to supply the card body and controls. Replace the note input
        with your own component. Move the root binding into the slot to replace
        the entire card. Omit either handle to hide that control. Preact’s
        WidgetGrid provides these same bindings to its child function.
      </p>
      {Object.entries(bindings).map(([name, code]) => (
        <ApiCodeExample
          key={name}
          title={`Dashboard ${name} binding`}
          label={name}
          code={code}
        />
      ))}
    </>
  );
}
