import { h } from 'preact';
import { CodeExample } from '../example-source';

const custom = `import {
  arrangeDashboard, editDashboardWidget,
  type DashboardLayoutOptions, type DashboardWidget,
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
tiles = arrangeDashboard(tiles);

// Supply your framework's state setter. Render one keyed child per tile.
function optionsFor(
  widgets: readonly ReportTile[],
  update: (next: ReportTile[]) => void,
): DashboardLayoutOptions<ReportTile> {
  return { widgets, onChange: update };
}`;

const bindings = {
  'React and Preact': `// Import useLayoutEffect, useRef and useState from react or preact/hooks.
const host = useRef<HTMLDivElement>(null);
const [items, setItems] = useState(tiles);
useLayoutEffect(() => {
  if (!host.current) return;
  return attachDashboardLayout(host.current, optionsFor(items, setItems));
}, [items]);
// Render the section with ref={host} and children keyed by item.id.`,
  Vue: `// In setup(), use ref="host" on the section.
import { shallowRef, watchPostEffect } from 'vue';
const host = shallowRef<HTMLElement>();
const items = shallowRef(tiles);
watchPostEffect((cleanup) => {
  if (!host.value) return;
  const options = optionsFor(items.value, next => items.value = next);
  cleanup(attachDashboardLayout(host.value, options));
});`,
  Svelte: `// In a Svelte 5 script, use bind:this={host} on the section.
let host: HTMLElement;
let items = $state.raw(tiles);
$effect(() => {
  const options = optionsFor(items, next => items = next);
  return attachDashboardLayout(host, options);
});`,
  Angular: `// In the component class, use #host on the section.
readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
readonly items = signal(tiles);
constructor() {
  afterRenderEffect((cleanup) => {
    const options = optionsFor(this.items(), next => this.items.set(next));
    cleanup(attachDashboardLayout(this.host().nativeElement, options));
  });
}`,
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
      <CodeExample
        title="Dashboard layout commands"
        label="Custom layouts · TypeScript"
        code={custom}
        preview={false}
      />
      <h4>Framework bindings</h4>
      <p>
        Use the markup above with <code>data-rv-widget</code> set to each tile
        ID. Import <code>attachDashboardLayout</code> from{' '}
        <code>@revolist/ui/native</code> and use the typed options above. Attach
        after rendering and dispose before rebinding or unmounting.
      </p>
      {Object.entries(bindings).map(([name, code]) => (
        <CodeExample
          key={name}
          title={`Dashboard ${name} binding`}
          label={name}
          code={code}
          preview={false}
        />
      ))}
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
