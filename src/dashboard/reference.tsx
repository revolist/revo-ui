import { h } from 'preact';
import { Highlight } from '../example-source';

const usage = `import { attachDashboardLayout } from '@revolist/ui/native';
import '@revolist/ui/styles.css';

// Each direct child has data-rv-widget="sales" or "orders".
// Inside it, add buttons with data-rv-move and data-rv-resize.
let widgets = [
  { id: 'sales', x: 0, y: 0, width: 8, height: 4 },
  { id: 'orders', x: 8, y: 0, width: 4, height: 4 },
];
const host = document.querySelector<HTMLElement>('#reports')!;
function bind() {
  return attachDashboardLayout(host, {
    widgets,
    onChange(next) {
      dispose();
      widgets = next;
      dispose = bind();
    },
  });
}
let dispose = bind();
// Call dispose() when the dashboard unmounts.`;
export function DashboardReference() {
  return (
    <section class="component-api" id="dashboard-api">
      <h3>API reference</h3>
      <p>
        Use <code>attachDashboardLayout</code> with your own charts and tables.
        Map one direct child to each widget ID. The host keeps the data and the
        saved layout.
      </p>
      <pre tabIndex={0} style={{ overflow: 'auto' }}>
        <Highlight code={usage} />
      </pre>
      <p>
        Positions start at zero. Set <code>columns</code>,{' '}
        <code>rowHeight</code> and <code>gap</code> to change the default 12
        columns, 72px rows and 12px gaps. Each widget accepts minimum and
        maximum spans on both axes.
      </p>
      <p>
        Use <code>addDashboardWidget</code> for the first available space,{' '}
        <code>compactDashboard</code> after removing a widget and{' '}
        <code>isDashboardLayout</code> to check stored positions before
        restoring them.
      </p>
      <p>
        Below <code>stackBelow</code> (640px by default), vertical moves edit
        reading order and vertical resizing edits height. Set it to zero to keep
        all columns.
      </p>
    </section>
  );
}
