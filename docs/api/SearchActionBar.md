# SearchActionBar

Text, search and numeric entry; field labels, validation, inline layouts and editor drafts.

[Live examples and formatted usage](https://ui.rv-grid.com/components/inputs-and-forms/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { SearchActionBar } from '@revolist/ui/preact'`

React: `import { SearchActionBar } from '@revolist/ui/react'`

Vue: `import { SearchActionBar } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="SearchActionBar"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop                | Type                                                                                | Required | Description |
| ------------------- | ----------------------------------------------------------------------------------- | -------- | ----------- |
| `actions`           | `ComponentChildren`                                                                 | No       |             |
| `className`         | `string \| undefined`                                                               | No       |             |
| `preset`            | `SearchInputPreset \| undefined`                                                    | No       |             |
| `value`             | `string \| undefined`                                                               | No       |             |
| `inputRef`          | `SearchInputRef<HTMLInputElement> \| undefined`                                     | No       |             |
| `rootClassName`     | `string \| undefined`                                                               | No       |             |
| `inputClassName`    | `string \| undefined`                                                               | No       |             |
| `iconClassName`     | `string \| undefined`                                                               | No       |             |
| `shortcutClassName` | `string \| undefined`                                                               | No       |             |
| `shortcut`          | `any`                                                                               | No       |             |
| `icon`              | `any`                                                                               | No       |             |
| `leading`           | `any`                                                                               | No       |             |
| `hideIcon`          | `boolean \| undefined`                                                              | No       |             |
| `trailing`          | `any`                                                                               | No       |             |
| `testId`            | `string \| undefined`                                                               | No       |             |
| `onValueChange`     | `((value: string, event: SearchInputEvent<HTMLInputElement>) => void) \| undefined` | No       |             |
| `onInput`           | `((event: SearchInputEvent<HTMLInputElement>) => void) \| undefined`                | No       |             |
| `type`              | `"search" \| "text" \| undefined`                                                   | No       |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `actions` | None |
| `default` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
