# SliderField

Scalar and interval controls with labels, value badges, thumb values, ticks and units.

[Live examples and formatted usage](https://ui.rv-grid.com/components/sliders/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { SliderField } from '@revolist/ui/preact'`

React: `import { SliderField } from '@revolist/ui/react'`

Vue: `import { SliderField } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="SliderField"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop              | Type                                                                                          | Required | Description                                                      |
| ----------------- | --------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------- |
| `label`           | `string`                                                                                      | Yes      |                                                                  |
| `layout`          | `"inline" \| "stacked" \| undefined`                                                          | No       |                                                                  |
| `valuePlacement`  | `"end" \| "thumb" \| "none" \| undefined`                                                     | No       |                                                                  |
| `formatValue`     | `((value: number) => string) \| undefined`                                                    | No       |                                                                  |
| `ticks`           | `number \| undefined`                                                                         | No       | Number of evenly spaced decorative tick marks, bounded to 2–101. |
| `accentColor`     | `string \| undefined`                                                                         | No       |                                                                  |
| `min`             | `number`                                                                                      | Yes      |                                                                  |
| `max`             | `number`                                                                                      | Yes      |                                                                  |
| `value`           | `number`                                                                                      | Yes      |                                                                  |
| `step`            | `string \| number \| undefined`                                                               | No       |                                                                  |
| `disabled`        | `boolean \| undefined`                                                                        | No       |                                                                  |
| `id`              | `string \| undefined`                                                                         | No       |                                                                  |
| `className`       | `string \| undefined`                                                                         | No       |                                                                  |
| `ariaLabel`       | `string`                                                                                      | Yes      |                                                                  |
| `ariaValueText`   | `string \| undefined`                                                                         | No       |                                                                  |
| `ariaDescribedBy` | `string \| undefined`                                                                         | No       |                                                                  |
| `onChange`        | `(value: number, event: Event & { currentTarget: HTMLInputElement; }) => void`                | Yes      |                                                                  |
| `onCommit`        | `((value: number, event: Event & { currentTarget: HTMLInputElement; }) => void) \| undefined` | No       |                                                                  |
| `onKeyDown`       | `((event: KeyboardEvent) => void) \| undefined`                                               | No       |                                                                  |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

No framework content slots are declared for this component.

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
