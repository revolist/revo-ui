<script lang="ts">
  import ReportGrid from './ReportGrid.svelte';
</script>

<ReportGrid>
  {#snippet children(item, handles)}
    <button {...handles.move}>{item.title}</button>
    <input aria-label="Note" />
    <button {...handles.resize}>Resize</button>
  {/snippet}
</ReportGrid>
