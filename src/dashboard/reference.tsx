import { h } from 'preact';
import { DashboardIntegrations } from './integrations';
import { ApiCodeExample } from '../api-disclosure';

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
const markup = `<section id="reports" aria-label="Reports">
  <article data-rv-card data-rv-widget="sales">
    <button data-rv-move>Sales</button>
    <!-- Mount your chart or grid here. -->
    <button data-rv-resize="se">Resize sales</button>
  </article>
  <article data-rv-card data-rv-widget="orders">
    <button data-rv-move>Orders</button>
    <button data-rv-resize="se">Resize orders</button>
  </article>
</section>`;

const library = `// Add to the options in bind(). The palette contains buttons
// such as <button data-rv-add="orders">Orders</button>.
palette: {
  element: document.querySelector<HTMLElement>('#library')!,
  create(type) {
    if (type !== 'orders') return;
    return { id: 'orders:' + crypto.randomUUID(), width: 4, height: 3 };
  },
},
removeTarget: document.querySelector<HTMLElement>('#remove')!,
onChange(next, id, action) {
  dispose();
  widgets = next;
  renderWidgets(host, next); // Your renderer mounts or removes widget content.
  dispose = bind();
},`;

const responsive = `// One set of rendered widgets. Each size can place the same IDs differently.
const desktop = [
  { id: 'sales', x: 0, y: 0, width: 8, height: 4 },
  { id: 'orders', x: 8, y: 0, width: 4, height: 4 },
];
const tablet = [
  { id: 'sales', x: 0, y: 0, width: 3, height: 5 },
  { id: 'orders', x: 3, y: 0, width: 3, height: 5 },
];
const dispose = attachDashboardLayout(host, {
  widgets: desktop,
  breakpoints: [
    { id: 'phone', maxWidth: 560, mode: 'stack', gap: 12 },
    { id: 'tablet', maxWidth: 960, mode: 'grid', columns: 6, widgets: tablet },
  ],
  onChange(next, widgetId, action, breakpoint) {
    // Update the matching layout, render the children and bind again.
    saveLayout(breakpoint ?? 'desktop', next, widgetId, action);
  },
});`;

export function DashboardExamples() {
  return (
    <section aria-labelledby="api-examples" class="component-api-content">
      <h3 id="api-examples">Examples</h3>
      <p>
        Use both snippets for a native dashboard. Provide a move handle and an
        optional resize handle inside each widget.
      </p>
      <ApiCodeExample
        title="Dashboard markup"
        label="Widget markup · HTML"
        code={markup}
      />
      <ApiCodeExample
        title="Dashboard setup"
        label="Attach the layout · TypeScript"
        code={usage}
      />
      <p>
        Accept incoming drops from a palette or remove widgets at a drop target.
        Offer a click-to-add action for keyboard users and narrow layouts.
      </p>
      <ApiCodeExample
        title="Dashboard widget library"
        label="Adding and removing widgets · TypeScript"
        code={library}
      />
      <p>
        Focus a handle and use the arrow keys to move or resize. Escape cancels
        a drag. Use <code>data-rv-resize</code> with n, s, e, w, ne, nw, se or
        sw. East is the inline end, which reverses in RTL.
      </p>
      <h4>Responsive layouts</h4>
      <p>
        Set <code>breakpoints</code> to give smaller containers their own
        columns, row height, gaps or widget arrangement. The narrowest matching
        breakpoint wins. Keep widget IDs consistent across sizes. The fourth
        <code> onChange</code> argument identifies the active breakpoint so the
        host can save each arrangement independently.
      </p>
      <ApiCodeExample
        title="Responsive dashboard layouts"
        label="Phone, tablet and desktop · TypeScript"
        code={responsive}
      />
      <DashboardIntegrations />
    </section>
  );
}
