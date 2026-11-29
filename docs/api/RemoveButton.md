# RemoveButton

Actions, grouped commands, toggled state, icons, compact sizing, busy states and pill corners.

[Live examples and formatted usage](https://ui.rv-grid.com/components/buttons/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { RemoveButton } from '@revolist/ui/preact'`

React: `import { RemoveButton } from '@revolist/ui/react'`

Vue: `import { RemoveButton } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="RemoveButton"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop          | Type                                                   | Required | Description                                                           |
| ------------- | ------------------------------------------------------ | -------- | --------------------------------------------------------------------- |
| `onClick`     | `(e: MouseEvent) => void`                              | Yes      |                                                                       |
| `disabled`    | `boolean \| undefined`                                 | No       |                                                                       |
| `rounded`     | `boolean \| undefined`                                 | No       |                                                                       |
| `onMouseDown` | `((event: MouseEvent) => void) \| undefined`           | No       |                                                                       |
| `onDblClick`  | `((event: MouseEvent) => void) \| undefined`           | No       |                                                                       |
| `className`   | `string \| undefined`                                  | No       |                                                                       |
| `locale`      | `{ title?: string; ariaLabel?: string; } \| undefined` | No       |                                                                       |
| `compact`     | `boolean \| undefined`                                 | No       | Compact hit area for an action embedded inside a selected-value chip. |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

No framework content slots are declared for this component.

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
