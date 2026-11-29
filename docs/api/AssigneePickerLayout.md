# AssigneePickerLayout

Assign people and edit their allocation units.

[Live examples and formatted usage](https://ui.rv-grid.com/components/assignee-field/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { AssigneePickerLayout } from '@revolist/ui/assignee'`

React: `import { AssigneePickerLayout } from '@revolist/ui/react'`

Vue: `import { AssigneePickerLayout } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="AssigneePickerLayout"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop            | Type                                       | Required | Description                                                               |
| --------------- | ------------------------------------------ | -------- | ------------------------------------------------------------------------- |
| `id`            | `string`                                   | Yes      |                                                                           |
| `options`       | `AssigneeOption[]`                         | Yes      |                                                                           |
| `value`         | `AssigneeAssignment[]`                     | Yes      |                                                                           |
| `change`        | `(value: AssigneeAssignment[]) => void`    | Yes      |                                                                           |
| `apply`         | `() => void`                               | Yes      |                                                                           |
| `cancel`        | `() => void`                               | Yes      |                                                                           |
| `theme`         | `string \| undefined`                      | No       |                                                                           |
| `defaultUnits`  | `number`                                   | Yes      |                                                                           |
| `showAvatars`   | `boolean \| undefined`                     | No       |                                                                           |
| `text`          | `AssigneeText \| undefined`                | No       |                                                                           |
| `autoApply`     | `boolean \| undefined`                     | No       | Apply completed edits automatically. Set false to require explicit Apply. |
| `showActions`   | `boolean \| undefined`                     | No       | Show Apply/Cancel buttons. Defaults to true only when autoApply is false. |
| `query`         | `string`                                   | Yes      |                                                                           |
| `onQueryChange` | `(value: string) => void`                  | Yes      |                                                                           |
| `searchRef`     | `RefObject<HTMLInputElement> \| undefined` | No       |                                                                           |
| `children`      | `ComponentChildren`                        | Yes      |                                                                           |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `default` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
