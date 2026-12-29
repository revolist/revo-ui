import { h } from 'preact';
import { DashboardIntegrations } from './integrations';
import { AdaptiveExample } from './adaptive-example';
import adaptiveSource from './adaptive-example.tsx?raw';
import { ApiCodeExample } from '../api-disclosure';
import { ReportWidgets } from './widget-grid-usage';
import widgetGridUsage from './widget-grid-usage.tsx?raw';
import widgetExampleStyles from './widget-examples.css?raw';
import { componentHref } from '../routing';

const usage = `import { attachDashboardLayout } from '@revolist/ui/native';
import '@revolist/ui/styles.css';

// Each direct child has data-rv-widget="sales" or "orders".
// Inside it, add buttons with data-rv-move and data-rv-resize.
const sampleWidgets = [
  { id: 'sales', x: 0, y: 0, width: 8, height: 4 },
  { id: 'orders', x: 8, y: 0, width: 4, height: 4 },
];
// The consuming app supplies sampleWidgets or passes [] to start empty.
let widgets = [...sampleWidgets];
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
const markup = `<div role="toolbar" aria-label="Widget grid controls">
  <!-- Render your own add, arrange or history controls here. -->
</div>
<section id="reports" aria-label="Reports">
  <article data-rv-card data-rv-widget="sales">
    <button data-rv-move>Sales</button>
    <p>Total revenue: $128,400</p>
    <!-- A real widget can mount its own chart or grid here. -->
    <button data-rv-resize="se">Resize sales</button>
  </article>
  <article data-rv-card data-rv-widget="orders">
    <button data-rv-move>Orders</button>
    <p>Orders this period: 846</p>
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
      <WidgetGridReference />
      <WidgetPlaygroundReferences />
      <ApiCodeExample
        title="Native widget markup"
        label="Widget markup · HTML"
        code={markup}
      />
      <ApiCodeExample
        title="Native grid setup"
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
      <AdaptiveReference />
      <GapFillReference />
      <DashboardIntegrations />
    </section>
  );
}

function WidgetGridReference() {
  return (
    <>
      <p>
        Pass your widgets to <code>WidgetGrid</code> as <code>layout</code> and
        save edits with <code>onLayoutChange</code>. Pass an empty array for an
        empty canvas or provide just the fields your cards render.
      </p>
      <p>
        Omit <code>x</code> and <code>y</code> to place widgets in the first
        open slots in array order. The grid reserves explicit positions first
        and honors any row or column you supply. The default card spans four
        columns and two rows, subject to the available columns and any size
        limits. An omitted height follows the tallest peer in its row. An
        omitted width follows the widest peer in its column. Cards without a
        sized peer use the available space. Resizing records a manual size on
        the edited axis. Clear that field to make it automatic again.
      </p>
      <ReportWidgets />
      <ApiCodeExample
        title="Widget grid with sample widgets"
        label="Custom widget content and controls · Preact"
        code={widgetGridUsage}
      />
      <p>
        Spread <code>root</code> onto your widget’s outer element. Mount any
        component inside it and choose where to put <code>move</code> and{' '}
        <code>resize</code>. The Orders card uses its own header and Details
        button and omits the resize handle. Its Details state stays with the
        card as you move it. Set <code>noResize</code> to also protect its size
        from layout operations such as gap fill.
      </p>
      <p>
        Pass <code>getKey</code> with a stable field if you rebuild your item
        objects between edits or supply a different saved arrangement at each
        breakpoint. For example, use{' '}
        <code>getKey=(item) =&gt; item.reportKey</code> with your existing
        report keys. <code>onLayoutChange</code> returns your items and a change
        with the affected item, action, and active breakpoint. The native
        controller uses IDs on both the records and widget elements.
      </p>
    </>
  );
}

function WidgetPlaygroundReferences() {
  const page = componentHref('dashboard');
  return (
    <>
      <h4>Try the layout and card examples</h4>
      <p>
        <a href={page + '#example-resize-and-fill-gaps'}>
          Resize and fill gaps
        </a>{' '}
        shows how five empty cards expand into vacant tracks.{' '}
        <a href={page + '#example-customize-widget-cards'}>
          Customize widget cards
        </a>{' '}
        shows a shared panel, an independent header and filter, and a custom
        card shell. Open <strong>View code</strong> for a short example or
        <strong> Full source</strong> for the complete TSX. Save these styles
        alongside the example as <code>widget-examples.css</code>.
      </p>
      <ApiCodeExample
        title="Widget example styles"
        label="Widget example styles · CSS"
        code={widgetExampleStyles}
      />
    </>
  );
}

function AdaptiveReference() {
  return (
    <>
      <h4>Fit expanding content</h4>
      <p>
        Set <code>sizeToContent</code> on a widget and wrap its natural-height
        content in a direct child with <code>data-rv-content</code>. The widget
        grows in row increments as the content changes and returns to its saved
        height when the content collapses. Set <code>maxHeight</code> to cap
        growth and add scrolling to the card if the cap can be reached. Locks
        and fixed sizes take precedence.
      </p>
      <AdaptiveExample />
      <ApiCodeExample
        title="Widget height fitted to content"
        label="Expandable report · Preact"
        code={adaptiveSource}
      />
    </>
  );
}

function GapFillReference() {
  return (
    <>
      <h4>Fill vacant cells</h4>
      <p>
        Set <code>gapFill</code> to <code>horizontal</code>,{' '}
        <code>vertical</code>, or <code>both</code>. Widgets can override the
        board with their own
        <code> gapFill</code> setting, including <code>off</code>. Fill is off
        by default. It keeps the configured space between cards and respects
        locked positions, fixed sizes, and maximum spans. Stacked layouts
        already fill the width and keep their original row heights.
      </p>
      <p>
        Resizing a stretched card records <code>pinnedAxis</code> as width,
        height or both. The unedited axis continues to follow the grid. Clear
        the pin to restore stretching, or omit a dimension for Auto. Other
        widgets can still stretch into the space that remains. While fill is
        active, use the lower corner to set the width or height without moving
        the card’s starting row and column. The widget’s stretch setting lets it
        fill that axis again.
      </p>
    </>
  );
}
