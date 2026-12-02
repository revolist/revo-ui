# Assistant result components

Import from `@revolist/ui/ai` or `@revolist/ui/preact`. React and Vue have
matching exports; Angular and Svelte can use the component catalog.

- `AiResultTable` (`table.tsx`): labeled scalar rows with semantic column headers, a caption, empty state and horizontal scrolling.
- `AiResultMetrics` (`metrics.tsx`): labeled metric cards for totals.
- `AiResultText` (`text.tsx`): escaped plain-text results.
- `AiResultView` (`index.tsx`): dispatches the discriminated `AiResultContent` union.

```ts
const presentation: AiResultContent = {
  kind: 'table',
  title: 'Visible summary',
  description: '46 visible records',
  columns: [{ label: 'Region' }, { label: 'Amount (Sum)', numeric: true }],
  rows: [['Europe', 42260]],
};
```

The adapter forwards `AiActionResult.presentation` to
`AiAssistantMountState.result`. It takes precedence over legacy `details`.
Raw action `data` is never automatically rendered or sent to a model. The local
transcript clones results up to 16 KiB each, subject to the whole-turn budget.
Standalone components receive results directly.

Hosts may supply `renderTable` on `mountAiAssistant` or `AiResultView` to use a
specialized table component. This is trusted application configuration, separate
from result data. The Pro assistant uses a read-only compact RevoGrid with capped
column widths and a bounded scroll viewport; standalone UI uses the semantic
table without a grid dependency.

For a new renderer, define the component and its discriminated data type here.
Register it in `AiResultView` and the AI/Preact exports and framework catalog;
regenerate adapters and test affected consumers. Domain actions supply labels
and scalar values. UI does not import products or infer domain types from JSON.
