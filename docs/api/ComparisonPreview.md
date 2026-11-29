# ComparisonPreview

Typography choices, icon choices, inspector sections, preview comparisons and contextual filter badges.

[Live examples and formatted usage](https://ui.rv-grid.com/components/formatting-controls/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { ComparisonPreview } from '@revolist/ui/preact'`

React: `import { ComparisonPreview } from '@revolist/ui/react'`

Vue: `import { ComparisonPreview } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="ComparisonPreview"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop                 | Type                                                                                                        | Required | Description |
| -------------------- | ----------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| `originalValue`      | `string`                                                                                                    | Yes      |             |
| `formatted`          | `ComponentChildren`                                                                                         | Yes      |             |
| `formattedStyle`     | `h.JSX.CSSProperties \| undefined`                                                                          | No       |             |
| `visual`             | `boolean \| undefined`                                                                                      | No       |             |
| `formattedClassName` | `string \| undefined`                                                                                       | No       |             |
| `labels`             | `{ readonly title: string; readonly original: string; readonly formatted: string; readonly hint: string; }` | Yes      |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `formatted` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
