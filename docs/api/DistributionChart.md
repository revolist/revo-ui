# DistributionChart

Compact bar, line and area charts with values, labels, tooltips and a composed range brush.

[Live examples and formatted usage](https://ui.rv-grid.com/components/charts-and-range-selection/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { DistributionChart } from '@revolist/ui/preact'`

React: `import { DistributionChart } from '@revolist/ui/react'`

Vue: `import { DistributionChart } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="DistributionChart"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop               | Type                                                                                 | Required | Description                                            |
| ------------------ | ------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------ |
| `data`             | `readonly DistributionChartDatum[]`                                                  | Yes      |                                                        |
| `ariaLabel`        | `string`                                                                             | Yes      |                                                        |
| `type`             | `DistributionChartType \| undefined`                                                 | No       |                                                        |
| `height`           | `number \| undefined`                                                                | No       |                                                        |
| `showPoints`       | `boolean \| undefined`                                                               | No       |                                                        |
| `showLabels`       | `boolean \| undefined`                                                               | No       | Optional category text; defaults to the tooltip title. |
| `showValues`       | `boolean \| undefined`                                                               | No       |                                                        |
| `showGrid`         | `boolean \| undefined`                                                               | No       |                                                        |
| `legend`           | `string \| undefined`                                                                | No       |                                                        |
| `formatValue`      | `((value: number) => string) \| undefined`                                           | No       |                                                        |
| `tooltip`          | `boolean \| undefined`                                                               | No       |                                                        |
| `tooltipIndicator` | `"none" \| "line" \| "dot" \| "dashed" \| undefined`                                 | No       |                                                        |
| `interpolation`    | `"step" \| "linear" \| undefined`                                                    | No       |                                                        |
| `areaFill`         | `"solid" \| "gradient" \| undefined`                                                 | No       |                                                        |
| `className`        | `string \| undefined`                                                                | No       |                                                        |
| `renderTooltip`    | `((datum: DistributionChartDatum, index: number) => ComponentChildren) \| undefined` | No       |                                                        |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `tooltip` | `datum: DistributionChartDatum`, `index: number` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.

## Multi-series charts

Pass `series` with labeled value arrays aligned to the `data` categories. Set `seriesMode="stacked"` for cumulative values or leave it as `overlay` to compare series on a shared scale. Each series may use a bar, line, or area presentation. See [compact chart options](../../package/distribution-chart/README.md) for details and examples.

## Doughnut charts

Use `slicePatterns` to assign `dots`, `stripes`, or an omitted pattern to each slice in data order. Bar charts also accept `barPattern` or a per-series `pattern`.

Set `type="donut"` to show part-to-whole values. Provide `sliceColors` to customize the segment colors and `centerLabel` for optional center text. Include the total in `ariaLabel` when it is meaningful. Hover or click a slice, or use the arrow keys to inspect its tooltip.
