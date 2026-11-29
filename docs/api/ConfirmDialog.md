# ConfirmDialog

Dialogs, confirmations, contextual surfaces and editable dialog sections with shared actions.

[Live examples and formatted usage](https://ui.rv-grid.com/components/dialogs-and-floating-surfaces/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { ConfirmDialog } from '@revolist/ui/preact'`

React: `import { ConfirmDialog } from '@revolist/ui/react'`

Vue: `import { ConfirmDialog } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="ConfirmDialog"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop           | Type                       | Required | Description |
| -------------- | -------------------------- | -------- | ----------- |
| `open`         | `boolean`                  | Yes      |             |
| `title`        | `string`                   | Yes      |             |
| `closeLabel`   | `string`                   | Yes      |             |
| `onClose`      | `() => void`               | Yes      |             |
| `children`     | `ComponentChildren`        | No       |             |
| `footer`       | `ComponentChildren`        | No       |             |
| `draggable`    | `boolean \| undefined`     | No       |             |
| `returnFocus`  | `HTMLElement \| undefined` | No       |             |
| `onConfirm`    | `() => void`               | Yes      |             |
| `confirmLabel` | `string`                   | Yes      |             |
| `cancelLabel`  | `string`                   | Yes      |             |
| `pending`      | `boolean \| undefined`     | No       |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `default` | None |
| `footer` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
