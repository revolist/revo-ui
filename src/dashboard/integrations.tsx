import { h } from 'preact';
import { ApiCodeExample } from '../api-disclosure';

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
  React: `import { useLayoutEffect, useRef, useState } from 'react';

// This component can also render by itself, outside the grid.
function ReportWidget({ item }: { item: ReportTile }) {
  return (
    <article data-rv-widget={item.id}>
      <header><button type="button" data-rv-move>{item.report}</button></header>
      <ReportContent report={item.report} />
      <button type="button" data-rv-resize="se">Resize</button>
    </article>
  );
}

function ReportGrid() {
  const host = useRef<HTMLElement>(null);
  const [items, setItems] = useState(tiles);
  useLayoutEffect(() => {
    if (!host.current) return;
    return attachDashboardLayout(host.current, optionsFor(items, setItems));
  }, [items]);
  return (
    <section ref={host}>
      {items.map(item => <ReportWidget key={item.id} item={item} />)}
    </section>
  );
}`,
  Vue: `<!-- ReportGrid.vue -->
<script setup lang="ts">
import { shallowRef, watchPostEffect } from 'vue';
import ReportWidget from './ReportWidget.vue';

const host = shallowRef<HTMLElement>();
const items = shallowRef(tiles);
watchPostEffect((cleanup) => {
  if (!host.value) return;
  const options = optionsFor(items.value, next => items.value = next);
  cleanup(attachDashboardLayout(host.value, options));
});
</script>

<template>
  <section ref="host">
    <ReportWidget v-for="item in items" :key="item.id" :item="item" />
  </section>
</template>

<!-- ReportWidget.vue template with an item prop -->
<template>
  <article :data-rv-widget="item.id">
    <button type="button" data-rv-move>{{ item.report }}</button>
    <ReportContent :report="item.report" />
    <button type="button" data-rv-resize="se">Resize</button>
  </article>
</template>`,
  Svelte: `<!-- ReportGrid.svelte -->
<script lang="ts">
  import ReportWidget from './ReportWidget.svelte';

  let host: HTMLElement;
  let items = $state.raw(tiles);
  $effect(() => {
    const options = optionsFor(items, next => items = next);
    return attachDashboardLayout(host, options);
  });
</script>

<section bind:this={host}>
  {#each items as item (item.id)}
    <ReportWidget {item} />
  {/each}
</section>

<!-- ReportWidget.svelte with an item prop -->
<article data-rv-widget={item.id}>
  <button type="button" data-rv-move>{item.report}</button>
  <ReportContent report={item.report} />
  <button type="button" data-rv-resize="se">Resize</button>
</article>`,
  Angular: `// ReportGrid component template
<section #host>
  @for (item of items(); track item.id) {
    <app-report-widget [item]="item" [attr.data-rv-widget]="item.id" />
  }
</section>

// In the ReportGrid component class
readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
readonly items = signal(tiles);
constructor() {
  afterRenderEffect((cleanup) => {
    const options = optionsFor(this.items(), next => this.items.set(next));
    cleanup(attachDashboardLayout(this.host().nativeElement, options));
  });
}

// In the separate ReportWidget component class, declare item = input.required<ReportTile>().
// Place drag and resize handles inside the component.
<button type="button" data-rv-move>{{ item().report }}</button>
<app-report-content [report]="item().report" />
<button type="button" data-rv-resize="se">Resize</button>`,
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
      <h4>Independent widgets in each framework</h4>
      <p>
        Give each report its own component so it can manage its own data and
        controls. The parent attaches <code>attachDashboardLayout</code> from{' '}
        <code>@revolist/ui/native</code> after rendering and disposes it when
        rebinding or unmounting. In Preact, <code>WidgetGrid</code> handles this
        binding for you, as shown above.
      </p>
      <p>
        Put <code>data-rv-widget</code> on each widget’s outer element. In
        Angular, put it on the widget component host, which is the grid’s direct
        child. Each widget can place the move and resize bindings on its own
        focusable controls and render any report component inside.
      </p>
      {Object.entries(bindings).map(([name, code]) => (
        <ApiCodeExample
          key={name}
          title={`Dashboard ${name} binding`}
          label={name}
          code={code}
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
