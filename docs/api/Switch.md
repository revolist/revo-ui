# Switch

Checkboxes, switches, radio groups, choice chips and option rows for independent or exclusive choices.

[Live examples and formatted usage](https://ui.rv-grid.com/components/selection-controls/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { Switch } from '@revolist/ui/preact'`

React: `import { Switch } from '@revolist/ui/react'`

Vue: `import { Switch } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="Switch"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop            | Type                               | Required | Description |
| --------------- | ---------------------------------- | -------- | ----------- |
| `onSelectionAnimationEnd` | `((checked: boolean) => void) \| undefined` | No | Called when a selection animation finishes; not emitted for cancelled or skipped motion. |
| `checked`       | `boolean`                          | Yes      |             |
| `onChange`      | `(checked: boolean) => void`       | Yes      |             |
| `label`         | `any`                              | Yes      |             |
| `ariaLabel`     | `string \| undefined`              | No       |             |
| `className`     | `string \| undefined`              | No       |             |
| `disabled`      | `boolean \| undefined`             | No       |             |
| `labelPosition` | `"before" \| "after" \| undefined` | No       |             |
| `title`         | `string \| undefined`              | No       |             |
| `testId`        | `string \| undefined`              | No       |             |

## Selection timing

Change callbacks run immediately and remain the source of truth for controlled state. `onSelectionAnimationEnd` is an optional notification for visual follow-up work; it fires only when a selection animation actually finishes. It does not fire for reduced motion, skipped or cancelled animations, superseded selections, or an unmounted control. Do not use it as the only place for required business logic.

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

No framework content slots are declared for this component.

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
