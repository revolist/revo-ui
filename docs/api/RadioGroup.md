# RadioGroup

Checkboxes, switches, radio groups, choice chips and option rows for independent or exclusive choices.

[Live examples and formatted usage](https://ui.rv-grid.com/components/selection-controls/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { RadioGroup } from '@revolist/ui/preact'`

React: `import { RadioGroup } from '@revolist/ui/react'`

Vue: `import { RadioGroup } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="RadioGroup"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop        | Type                        | Required | Description |
| ----------- | --------------------------- | -------- | ----------- |
| `value`     | `T`                         | Yes      |             |
| `options`   | `readonly RadioOption<T>[]` | Yes      |             |
| `className` | `string \| undefined`       | No       |             |
| `onChange`  | `(value: T) => void`        | Yes      |             |
| `label`     | `string`                    | Yes      |             |
| `disabled`  | `boolean \| undefined`      | No       |             |
| `name`      | `string \| undefined`       | No       |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `optionLabel` | `option: Omit<RadioOption<string \| number>, "label"> & Partial<Pick<RadioOption<string \| number>, "label">>`, `index: number` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
