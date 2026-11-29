# FormField

Text, search and numeric entry; field labels, validation, inline layouts and editor drafts.

[Live examples and formatted usage](https://ui.rv-grid.com/components/inputs-and-forms/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { FormField } from '@revolist/ui/preact'`

React: `import { FormField } from '@revolist/ui/react'`

Vue: `import { FormField } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="FormField"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop        | Type                  | Required | Description                                                                   |
| ----------- | --------------------- | -------- | ----------------------------------------------------------------------------- |
| `label`     | `ComponentChildren`   | Yes      |                                                                               |
| `children`  | `ComponentChildren`   | Yes      |                                                                               |
| `hint`      | `ComponentChildren`   | No       |                                                                               |
| `hintId`    | `string \| undefined` | No       | Supply an instance-unique ID when rendering a hint through the native helper. |
| `labelId`   | `string \| undefined` | No       |                                                                               |
| `className` | `string \| undefined` | No       |                                                                               |
| `controlId` | `string \| undefined` | No       | Associates a separately identified control; implicit labels need no ID.       |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `label` | None |
| `default` | None |
| `hint` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
