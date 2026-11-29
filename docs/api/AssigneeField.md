# AssigneeField

Single or multiple selections, searchable options, selected-value templates, avatars, resource lists and assignee fields.

[Live examples and formatted usage](https://ui.rv-grid.com/components/assignee-field/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { AssigneeField } from '@revolist/ui/assignee'`

React: `import { AssigneeField } from '@revolist/ui/react'`

Vue: `import { AssigneeField } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="AssigneeField"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop           | Type                                                                                                                                     | Required | Description |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| `value`        | `unknown`                                                                                                                                | Yes      |             |
| `options`      | `AssigneeFieldOptions`                                                                                                                   | Yes      |             |
| `theme`        | `string \| undefined`                                                                                                                    | No       |             |
| `renderPicker` | `((props: AssigneePickerProps) => ComponentChildren) \| undefined`                                                                       | No       |             |
| `renderValue`  | `((h: Parameters<NonNullable<DropdownProps<AssigneeId>["renderValue"]>>[0], option: AssigneeOption, units: number) => any) \| undefined` | No       |             |
| `save`         | `(value: AssigneeAssignment[]) => void`                                                                                                  | Yes      |             |
| `cancel`       | `() => void`                                                                                                                             | Yes      |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `picker` | `props: AssigneePickerProps` |
| `value` | `option: AssigneeOption`, `units: number` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
