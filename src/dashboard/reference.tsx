import { h } from 'preact';
import { DashboardIntegrations } from './integrations';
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
        <Highlight code={markup} />
      </pre>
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
      <h4>Editing and placement</h4>
      <p>
        Drag a handle or focus it and use the arrow keys. Escape cancels an
        active drag. Set <code>data-rv-resize</code> to n, s, e, w, ne, nw, se
        or sw. The default is se. East is the inline end, which reverses in RTL.
        Set <code>locked</code> to reserve a rectangle. Use <code>noMove</code>{' '}
        or <code>noResize</code> to disable only the direct gesture while
        allowing neighboring widgets to push that item.
      </p>
      <p>
        Choose Fix sizes to keep all current spans, or toggle Fix size in a
        single widget header. A fixed widget still moves. Its width and height
        are measured in grid tracks and adapt to the container. Lock also pins
        its position. Compact fills available spaces across columns without
        changing spans. Auto-pack closes vertical gaps during edits and packs
        the remaining widgets after removal. Turn it off to keep gaps (
        <code>float: true</code>).
      </p>
      <p>
        Below <code>stackBelow</code> (640px by default), vertical moves edit
        reading order and vertical resizing edits height. Set it to zero to keep
        all columns.
      </p>
      <LibraryReference />
      <DashboardIntegrations />
    </section>
  );
}

function LibraryReference() {
  return (
    <>
      <h4>Adding, removing and saving widgets</h4>
      <pre tabIndex={0} style={{ overflow: 'auto' }}>
        <Highlight code={library} />
      </pre>
      <p>
        Each accepted drop calls <code>onChange(next, id, action)</code> once.
        Actions are move, resize, add and remove. The removed ID is absent from
        the next layout. Style <code>[data-rv-hover]</code> on the removal
        target for feedback. Keep a click handler on library buttons for
        keyboard use and stacked screens.
      </p>
      <p>
        In the example, open Edit layout and choose Layouts to export or import
        JSON. Save the widget array separately from report data. Validate
        geometry with <code>isDashboardLayout</code> and check IDs against your
        permitted widget types before rendering saved layouts.
      </p>
    </>
  );
}
