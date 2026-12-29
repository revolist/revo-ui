# BenchmarkCard

Compare a metric with a benchmark in a compact card.

[Live example](https://ui.rv-grid.com/components/benchmark-card/) · [Component index](../component-reference.md)

```ts
import { createBenchmarkCardContent } from '@revolist/ui/benchmark-card';
```

## Options

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `title` | `string` | Yes | Card heading. |
| `description` | `string \| undefined` | No | Supporting text below the heading. |
| `badge` | `string \| undefined` | No | Optional short badge in the header. |
| `value` | `string` | Yes | Formatted metric value. |
| `detail` | `string \| undefined` | No | Supporting text below the metric value. |
| `change` | `string \| undefined` | No | Formatted change text. |
| `changeTone` | `"neutral" \| "positive" \| "negative" \| undefined` | No | Semantic tone for the change text. Defaults to neutral. |
| `benchmark` | `string \| undefined` | No | Formatted benchmark comparison text. |
| `progress` | `{ value: number; min?: number; max?: number; label: string; } \| undefined` | No | Optional progress meter with an accessible label. Its default range is 0–100. |

## Functions

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `createBenchmarkCardContent` | `(doc: Document, content: BenchmarkCardContent) => HTMLElement` | Yes | Create safe, presentation-only benchmark content in the supplied document. |

## Framework slots

This entry has no framework adapter slots.
