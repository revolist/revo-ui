# DateTimeField

DateTimeField inputs and configurable date/time editor compositions.

[Live examples and formatted usage](https://ui.rv-grid.com/components/date-and-time-fields/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { DateTimeField } from '@revolist/ui/date-time'`

React: `import { DateTimeField } from '@revolist/ui/react'`

Vue: `import { DateTimeField } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="DateTimeField"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

The field popup hides duplicate date and time inputs by default. Pass `picker={{ dateInput: true, timeInput: true }}` to show them when needed.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop            | Type                                                              | Required | Description                                                          |
| --------------- | ----------------------------------------------------------------- | -------- | -------------------------------------------------------------------- |
| `kind`          | `LocalDateControlKind \| undefined`                               | No       |                                                                      |
| `value`         | `string`                                                          | Yes      |                                                                      |
| `required`      | `boolean \| undefined`                                            | No       |                                                                      |
| `disabled`      | `boolean \| undefined`                                            | No       |                                                                      |
| `readOnly`      | `boolean \| undefined`                                            | No       |                                                                      |
| `picker`        | `Omit<TemporalPickerOptions, "selection" \| "kind"> \| undefined` | No       |                                                                      |
| `onValueChange` | `((value: string) => void) \| undefined`                          | No       |                                                                      |
| `formatValue`   | `((value: string) => string) \| undefined`                        | No       | Existing product text adapters can keep their custom display/parser. |
| `parseValue`    | `((text: string) => string \| undefined) \| undefined`            | No       |                                                                      |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `default` | None |
| `calendarFooter` | None |
| `calendarDay` | `date: ISODateString`, `context: CalendarDayContext` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
