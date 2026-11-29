# Disclosure

Compose panes, split layouts, panels and disclosures with an interactive resize divider.

[Live examples and formatted usage](https://ui.rv-grid.com/components/layout/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { Disclosure } from '@revolist/ui/preact'`

React: `import { Disclosure } from '@revolist/ui/react'`

Vue: `import { Disclosure } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="Disclosure"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop        | Type                                                         | Required | Description |
| ----------- | ------------------------------------------------------------ | -------- | ----------- |
| `children`  | `ComponentChildren`                                          | No       |             |
| `className` | `string \| undefined`                                        | No       |             |
| `label`     | `string \| undefined`                                        | No       |             |
| `summary`   | `ComponentChildren`                                          | Yes      |             |
| `open`      | `boolean \| undefined`                                       | No       |             |
| `onToggle`  | `h.JSX.GenericEventHandler<HTMLDetailsElement> \| undefined` | No       |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `default` | None |
| `summary` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
