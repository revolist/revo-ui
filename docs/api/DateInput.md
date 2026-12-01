# DateInput

Enter a Gregorian date with editable month, day, and year segments.

[Live examples and formatted usage](https://ui.rv-grid.com/components/date-and-time-fields/#example-date-input) · [Component index](../../README.md#complete-component-reference)

Preact: `import { DateInput } from '@revolist/ui/preact'`

React: `import { DateInput } from '@revolist/ui/react'`

Vue: `import { DateInput } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="DateInput"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop | Type | Required | Description |
| --- | --- | --- | --- |
| `value` | `string \| null \| undefined` | No | ISO date (YYYY-MM-DD), or null for an empty controlled field. |
| `defaultValue` | `string \| null \| undefined` | No | Initial ISO date for an uncontrolled field. |
| `onValueChange` | `((value: ISODateString \| null) => void) \| undefined` | No | Emits a complete, in-range ISO date, or null when the draft ceases to be valid. |
| `format` | `"iso" \| "eu" \| "us" \| "locale" \| undefined` | No | Numeric display order. Defaults to the given or browser locale. |
| `locale` | `string \| undefined` | No | BCP 47 locale used for date order, separators, and digit recognition. |
| `min` | `string \| undefined` | No | Earliest accepted ISO date, inclusive. |
| `max` | `string \| undefined` | No | Latest accepted ISO date, inclusive. |
| `name` | `string \| undefined` | No | The form entry uses ISO format independently of the display order. |
| `required` | `boolean \| undefined` | No | Require a complete date before form submission. |
| `disabled` | `boolean \| undefined` | No | Disable the field and omit it from form submission. |
| `readOnly` | `boolean \| undefined` | No | Keep the field focusable and submittable while blocking edits. |
| `invalid` | `boolean \| undefined` | No | Mark the segments invalid for host validation. |
| `text` | `Partial<DateInputText> \| undefined` | No | Override the segment labels, mask placeholders, and validation messages. |
| `label` | `string \| undefined` | No | Accessible name for the date group. |
| `aria-label` | `string \| undefined` | No | Accessible name for the group, taking precedence over label. |
| `aria-labelledby` | `string \| undefined` | No | ID of visible text that names the date group. |
| `aria-describedby` | `string \| undefined` | No | IDs of explanatory text or validation messages for the group. |
| `id` | `string \| undefined` | No | DOM ID for the date group. |
| `className` | `string \| undefined` | No | Additional CSS classes for the date group. |
| `preset` | `ClassPreset \| undefined` | No | Portable class preset applied to the date group. |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

No framework content slots are declared for this component.

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.

## Keyboard editing

Type digits or paste a complete ISO date or a date in the displayed order. Use Tab or Left and Right to move between segments. Up and Down step the focused segment and wrap within its range. Page Up and Page Down step by larger amounts. Home and End select the segment's minimum or maximum. Backspace and Delete remove the last digit or move to the preceding segment if the current one is empty.

Pass `locale` to choose the date order and separator, or set `format` to `"iso"`, `"us"`, or `"eu"`. The control keeps incomplete and invalid dates visible while you edit. A named field submits the valid ISO date or an empty string. Pass `text` to translate segment labels, placeholders, and validation messages.

## Connect a date picker

Use one controlled ISO date for both controls. Set `dateInput={false}` on `DatePicker` so it renders a calendar trigger beside the segmented editor. `DateInput` represents an empty or incomplete date as `null`, while `DatePicker` uses `undefined` for an empty selection. Convert between those values at the picker boundary. In a form, set `name` on `DateInput` so the pair submits one value. Pass equivalent bounds to both controls when limiting the date range.

See the [combined example](https://ui.rv-grid.com/components/date-and-time-fields/#example-date-input-with-calendar) for the value wiring and a custom calendar button.
