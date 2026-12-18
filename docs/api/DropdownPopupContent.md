# DropdownPopupContent

Single and multiple selects, editable autocomplete, optional tags and remote record lookup.

[Live examples and formatted usage](https://ui.rv-grid.com/components/multi-selects-autocomplete/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { DropdownPopupContent } from '@revolist/ui/preact'`

React: `import { DropdownPopupContent } from '@revolist/ui/react'`

Vue: `import { DropdownPopupContent } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="DropdownPopupContent"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop                | Type                                                                                           | Required | Description                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------- |
| `preset`            | `ClassPreset \| undefined`                                                                     | No       |                                                                      |
| `options`           | `DropdownOption<T>[]`                                                                          | Yes      |                                                                      |
| `selectedValues`    | `DropdownOption<T>[] \| undefined`                                                             | No       |                                                                      |
| `remote`            | `DropdownRemoteControls<T> \| undefined`                                                       | No       |                                                                      |
| `value`             | `T \| T[] \| undefined`                                                                        | Yes      |                                                                      |
| `onChange`          | `(value: T \| T[]) => void`                                                                    | Yes      |                                                                      |
| `config`            | `DropdownConfig<T>`                                                                            | Yes      |                                                                      |
| `multiSelect`       | `boolean`                                                                                      | Yes      |                                                                      |
| `search`            | `boolean`                                                                                      | Yes      |                                                                      |
| `searchPlaceholder` | `string`                                                                                       | Yes      |                                                                      |
| `listboxId`         | `string`                                                                                       | Yes      |                                                                      |
| `searchId`          | `string`                                                                                       | Yes      |                                                                      |
| `renderOption`      | `((h: any, option: DropdownOption<T>, isSelected: boolean) => ComponentChildren) \| undefined` | No       |                                                                      |
| `renderNoResults`   | `((h: any) => ComponentChildren) \| undefined`                                                 | No       |                                                                      |
| `onClose`           | `(focusNext?: boolean) => void`                                                                | Yes      |                                                                      |
| `onDismiss`         | `(() => void) \| undefined`                                                                    | No       | Closes from the keyboard and returns focus to the trigger.           |
| `onTabNavigation`   | `(() => void) \| undefined`                                                                    | No       |                                                                      |
| `triggerKeyHandler` | `{ current: ((event: KeyboardEvent) => void) \| null; } \| undefined`                          | No       | Receives the popup keyboard handler while the trigger retains focus. |
| `theme`             | `string \| null \| undefined`                                                                  | No       |                                                                      |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `option` | `option: DropdownOption<unknown>`, `selected: boolean` |
| `noResults` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
