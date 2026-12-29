<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    createWidgetGrid,
    type WidgetGridBindings,
  } from '@revolist/ui/native';
  import '@revolist/ui/styles.css';
  type Report = { title: string };
  let { children }: { children: Snippet<[Report, WidgetGridBindings]> } =
    $props();
  const grid = createWidgetGrid<Report>((item) => item.title);
  let host: HTMLElement;
  let layout = $state.raw([{ title: 'Income' }, { title: 'Orders' }]);
  $effect(() =>
    grid.attach(host, {
      layout,
      options: { columns: 8 },
      onLayoutChange: (next) => (layout = next),
    }),
  );
</script>

<section bind:this={host}>
  {#each layout as item (item.title)}
    {@const handles = grid.bindings(item)}
    <article {...handles.root}>{@render children(item, handles)}</article>
  {/each}
</section>
