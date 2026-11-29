# ActivityMessage

Compose an activity entry from an avatar, timestamp, header, body, details and actions.

[Live examples and formatted usage](https://ui.rv-grid.com/components/activity-messages/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { ActivityMessage } from '@revolist/ui/preact'`

React: `import { ActivityMessage } from '@revolist/ui/react'`

Vue: `import { ActivityMessage } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="ActivityMessage"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop        | Type                  | Required | Description |
| ----------- | --------------------- | -------- | ----------- |
| `className` | `string \| undefined` | No       |             |
| `avatar`    | `ComponentChildren`   | Yes      |             |
| `timestamp` | `ComponentChildren`   | Yes      |             |
| `header`    | `ComponentChildren`   | No       |             |
| `children`  | `ComponentChildren`   | Yes      |             |
| `actions`   | `ComponentChildren`   | No       |             |
| `details`   | `ComponentChildren`   | No       |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `avatar` | None |
| `timestamp` | None |
| `header` | None |
| `default` | None |
| `actions` | None |
| `details` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
