# MetricProgressRow

Show a metric alongside its progress toward a target.

[Live example](https://ui.rv-grid.com/components/metric-progress-row/) · [Component index](../component-reference.md)

```ts
import { createMetricProgressRow } from '@revolist/ui/native';
```

## Options

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `label` | `string` | Yes | Visible metric label. |
| `meterLabel` | `string` | Yes | Accessible name for the progress bar. |
| `value` | `number \| null` | Yes | Meter value. Null and non-finite values display as zero. |
| `maximum` | `number` | Yes | Upper bound of the progress scale. Invalid or non-positive values use 1. |
| `formattedValue` | `string` | Yes | Display-ready metric value. The host chooses how to format missing values. |
| `detail` | `string \| undefined` | No | Optional supporting text. |
| `detailClassName` | `string \| undefined` | No | Additional CSS classes for the detail text. |
| `className` | `string \| undefined` | No | Additional CSS classes for the row. |

## Functions

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `createMetricProgressRow` | `(doc: Document, options: MetricProgressRowOptions) => HTMLElement` | Yes | Create a labelled metric row while leaving formatting and wording to the host. |

## Framework slots

This entry has no framework adapter slots.
