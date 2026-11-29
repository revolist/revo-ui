# BarChart

Compact bar, line and area charts with values, labels, tooltips and a composed range brush.

[Live examples and formatted usage](https://ui.rv-grid.com/components/charts-and-range-selection/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { BarChart } from '@revolist/ui/preact'`

React: `import { BarChart } from '@revolist/ui/react'`

Vue: `import { BarChart } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="BarChart"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop               | Type                                                                                             | Required | Description                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------ | -------- | ---------------------------------------------------------------------- |
| `barColor`         | `string \| ((datum: DistributionChartDatum, index: number) => string \| undefined) \| undefined` | No       | CSS color or per-bar rule. Return undefined to retain the theme color. |
| `className`        | `string \| undefined`                                                                            | No       |                                                                        |
| `height`           | `number \| undefined`                                                                            | No       |                                                                        |
| `ariaLabel`        | `string`                                                                                         | Yes      |                                                                        |
| `data`             | `readonly DistributionChartDatum[]`                                                              | Yes      |                                                                        |
| `showPoints`       | `boolean \| undefined`                                                                           | No       |                                                                        |
| `showLabels`       | `boolean \| undefined`                                                                           | No       | Optional category text; defaults to the tooltip title.                 |
| `showValues`       | `boolean \| undefined`                                                                           | No       |                                                                        |
| `showGrid`         | `boolean \| undefined`                                                                           | No       |                                                                        |
| `legend`           | `string \| undefined`                                                                            | No       |                                                                        |
| `formatValue`      | `((value: number) => string) \| undefined`                                                       | No       |                                                                        |
| `tooltip`          | `boolean \| undefined`                                                                           | No       |                                                                        |
| `tooltipIndicator` | `"none" \| "line" \| "dot" \| "dashed" \| undefined`                                             | No       |                                                                        |
| `interpolation`    | `"step" \| "linear" \| undefined`                                                                | No       |                                                                        |
| `areaFill`         | `"solid" \| "gradient" \| undefined`                                                             | No       |                                                                        |
| `renderTooltip`    | `((datum: DistributionChartDatum, index: number) => ComponentChildren) \| undefined`             | No       |                                                                        |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `tooltip` | `datum: DistributionChartDatum`, `index: number` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.

## Multi-series charts

Use `barPattern="dots"` or `barPattern="stripes"` for a single series. For multi-series bars, set `pattern` on each series to distinguish them without relying on color alone.

Pass `series` with labeled value arrays aligned to the `data` categories. Set `seriesMode="stacked"` for cumulative values or leave it as `overlay` to compare series on a shared scale. Each series may use a bar, line, or area presentation. See [compact chart options](../../package/distribution-chart/README.md) for details and examples.
