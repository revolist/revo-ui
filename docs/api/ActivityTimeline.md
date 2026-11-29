# ActivityTimeline

Compose an activity entry from an avatar, timestamp, header, body, details and actions.

[Live examples and formatted usage](https://ui.rv-grid.com/components/activity-timeline/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { ActivityTimeline } from '@revolist/ui/preact'`

React: `import { ActivityTimeline } from '@revolist/ui/react'`

Vue: `import { ActivityTimeline } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="ActivityTimeline"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

Set `orientation` to `vertical` (the default) or `horizontal`, and `layout` to `standard`, `leading`, `alternating`, or `compact`. Each entry can provide a `state` of `complete`, `current`, `upcoming`, or `error`; a current entry is marked with `aria-current="step"`. Supply accessible status text in the entry content when the visual state needs to be announced.

With a vertical `leading` layout, timestamps appear before the track on wider screens and above the entry on narrow screens. In a horizontal `leading` layout, timestamps appear above the track.

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop | Type | Required | Description |
| --- | --- | --- | --- |
| `label` | `string` | Yes | Accessible name of the timeline. |
| `entries` | `readonly ActivityTimelineEntry[]` | Yes | Events in the order supplied by the host. |
| `orientation` | `"vertical" \| "horizontal"` | No | Direction of the event track; defaults to `vertical`. |
| `layout` | `"standard" \| "leading" \| "alternating" \| "compact"` | No | Layout of dates and events; defaults to `standard`. |
| `preset` | `ClassPreset \| undefined` | No | Optional presentation preset. |
| `className` | `string \| undefined` | No | Additional root class names. |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `entryAvatar` | `entry: Omit<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content"> & Partial<Pick<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content">>`, `index: number` |
| `entryTimestamp` | `entry: Omit<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content"> & Partial<Pick<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content">>`, `index: number` |
| `entryHeader` | `entry: Omit<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content"> & Partial<Pick<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content">>`, `index: number` |
| `entryContent` | `entry: Omit<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content"> & Partial<Pick<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content">>`, `index: number` |
| `entryActions` | `entry: Omit<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content"> & Partial<Pick<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content">>`, `index: number` |
| `entryDetails` | `entry: Omit<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content"> & Partial<Pick<ActivityTimelineEntry, "avatar" \| "timestamp" \| "content">>`, `index: number` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
