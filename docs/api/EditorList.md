# EditorList

Switch content, group options and present plain, icon or descriptive selection rows.

[Live examples and formatted usage](https://ui.rv-grid.com/components/tabs-and-lists/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { EditorList } from '@revolist/ui/preact'`

React: `import { EditorList } from '@revolist/ui/react'`

Vue: `import { EditorList } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="EditorList"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop            | Type                                      | Required | Description                                                                                                                                                                                                                               |
| --------------- | ----------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`         | `string`                                  | Yes      |                                                                                                                                                                                                                                           |
| `onSelect`      | `(value: string) => void`                 | Yes      |                                                                                                                                                                                                                                           |
| `listRef`       | `Ref<HTMLDivElement> \| undefined`        | No       |                                                                                                                                                                                                                                           |
| `variant`       | `"default" \| "plain" \| undefined`       | No       | Omit the inner frame when the list sits inside an editor pane.                                                                                                                                                                            |
| `spacing`       | `"default" \| "comfortable" \| undefined` | No       | Additional room around icon/description rows.                                                                                                                                                                                             |
| `options`       | `readonly ListboxItem[] \| undefined`     | No       | Options as data, drawn by the shared list view. Use either this or &#96;ListboxOption&#96; children.                                                                                                                                      |
| `value`         | `string \| undefined`                     | No       | The selected option's value when &#96;options&#96; is used.                                                                                                                                                                               |
| `autoFocus`     | `boolean \| undefined`                    | No       | Focus the list when a surrounding popup opens.                                                                                                                                                                                            |
| `virtualScroll` | `VirtualScroll \| undefined`              | No       | With &#96;options&#96;, long lists render only the rows in view. &#96;false&#96; renders every row; &#96;{ minRows, overscan }&#96; sets where windowing starts (100 rows by default) and how many extra rows render beyond the view (6). |
| `children`      | `ComponentChildren`                       | No       |                                                                                                                                                                                                                                           |
| `className`     | `string \| undefined`                     | No       |                                                                                                                                                                                                                                           |
| `preset`        | `ClassPreset \| undefined`                | No       |                                                                                                                                                                                                                                           |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `default` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
