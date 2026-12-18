# Tree

Browse hierarchical data and explore changed files.

[Live examples and formatted usage](https://ui.rv-grid.com/components/tree/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { Tree } from '@revolist/ui/preact'`

React: `import { Tree } from '@revolist/ui/react'`

Vue: `import { Tree } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="Tree"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop               | Type                                     | Required | Description                                                                                                                                                                                                       |
| ------------------ | ---------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nodes`            | `readonly TreeNode[]`                    | Yes      | Root nodes in display order.                                                                                                                                                                                      |
| `label`            | `string`                                 | Yes      | Accessible name for the tree.                                                                                                                                                                                     |
| `value`            | `string \| undefined`                    | No       | Controlled selected node ID.                                                                                                                                                                                      |
| `defaultValue`     | `string \| undefined`                    | No       | Initially selected node ID when uncontrolled.                                                                                                                                                                     |
| `expanded`         | `readonly string[] \| undefined`         | No       | Controlled IDs of expanded branches.                                                                                                                                                                              |
| `defaultExpanded`  | `readonly string[] \| undefined`         | No       | Initially expanded branch IDs when uncontrolled.                                                                                                                                                                  |
| `onValueChange`    | `((id: string) => void) \| undefined`    | No       | Called after an enabled node is selected.                                                                                                                                                                         |
| `onExpandedChange` | `((ids: string[]) => void) \| undefined` | No       | Called with expanded branch IDs after disclosure changes.                                                                                                                                                         |
| `preset`           | `ClassPreset \| undefined`               | No       | Optional shared presentation preset.                                                                                                                                                                              |
| `className`        | `string \| undefined`                    | No       | Additional root class names.                                                                                                                                                                                      |
| `virtualScroll`    | `VirtualScroll \| undefined`             | No       | Long lists render only the rows in view. &#96;false&#96; renders every row; &#96;{ minRows, overscan }&#96; sets where windowing starts (100 rows by default) and how many extra rows render beyond the view (6). |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

No framework content slots are declared for this component.

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
