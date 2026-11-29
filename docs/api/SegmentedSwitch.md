# SegmentedSwitch

Switch content, group options and present plain, icon or descriptive selection rows.

[Live examples and formatted usage](https://ui.rv-grid.com/components/tabs-and-lists/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { SegmentedSwitch } from '@revolist/ui/preact'`

React: `import { SegmentedSwitch } from '@revolist/ui/react'`

Vue: `import { SegmentedSwitch } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="SegmentedSwitch"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop              | Type                                                                                                                             | Required | Description                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| `onSelectionAnimationEnd` | `((value: T, option: SegmentedSwitchOption<T>) => void) \| undefined` | No | Called when a selection animation finishes; not emitted for cancelled or skipped motion. |
| `value`           | `T`                                                                                                                              | Yes      |                                                                                        |
| `options`         | `SegmentedSwitchOption<T>[]`                                                                                                     | Yes      |                                                                                        |
| `onChange`        | `(value: T, option: SegmentedSwitchOption<T>, event?: MouseEvent \| KeyboardEvent) => void`                                                                           | Yes      |                                                                                        |
| `ariaLabel`       | `string \| undefined`                                                                                                            | No       |                                                                                        |
| `className`       | `string \| undefined`                                                                                                            | No       |                                                                                        |
| `itemClassName`   | `string \| undefined`                                                                                                            | No       |                                                                                        |
| `countClassName`  | `string \| undefined`                                                                                                            | No       |                                                                                        |
| `activeClassName` | `string \| undefined`                                                                                                            | No       |                                                                                        |
| `disabled`        | `boolean \| undefined`                                                                                                           | No       |                                                                                        |
| `iconOnly`        | `boolean \| undefined`                                                                                                           | No       | Compact icon layout. Supply icons through renderOption and text through option labels. |
| `title`           | `string \| undefined`                                                                                                            | No       |                                                                                        |
| `role`            | `SegmentedSwitchRole \| undefined`                                                                                               | No       |                                                                                        |
| `testId`          | `string \| undefined`                                                                                                            | No       |                                                                                        |
| `renderOption`    | `((option: SegmentedSwitchOption<T>, state: { active: boolean; disabled: boolean; }) => SegmentedSwitchRenderable) \| undefined` | No       |                                                                                        |
| `renderCount`     | `((option: SegmentedSwitchOption<T>, state: { active: boolean; disabled: boolean; }) => SegmentedSwitchRenderable) \| undefined` | No       |                                                                                        |

## Selection timing

Change callbacks run immediately and remain the source of truth for controlled state. `onSelectionAnimationEnd` is an optional notification for visual follow-up work; it fires only when a selection animation actually finishes. It does not fire for reduced motion, skipped or cancelled animations, superseded selections, or an unmounted control. Do not use it as the only place for required business logic.

For example, update the selected view immediately, then run optional visual follow-up work after its indicator finishes:

```tsx
<SegmentedSwitch
  value={view}
  options={views}
  onChange={(next) => setView(next)}
  onSelectionAnimationEnd={(next) => announceVisualCompletion(next)}
/>
```

In a named Angular adapter, the corresponding `(selectionAnimationEnd)` output emits the selected value; `uiEvent` exposes the full callback argument list.

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `option` | `option: SegmentedSwitchOption<SegmentedSwitchValue>`, `state: { active: boolean; disabled: boolean; }` |
| `count` | `option: SegmentedSwitchOption<SegmentedSwitchValue>`, `state: { active: boolean; disabled: boolean; }` |
| `optionLabel` | `option: Omit<SegmentedSwitchOption<SegmentedSwitchValue>, "label"> & Partial<Pick<SegmentedSwitchOption<SegmentedSwitchValue>, "label">>`, `index: number` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
