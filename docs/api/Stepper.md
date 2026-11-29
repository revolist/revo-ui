# Stepper

Show progress and guide users through a workflow with optional inline panels.

[Live examples and formatted usage](https://ui.rv-grid.com/components/stepper/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { Stepper } from '@revolist/ui/preact'`

React: `import { Stepper } from '@revolist/ui/react'`

Vue: `import { Stepper } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="Stepper"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

Set `appearance` to `default`, `dots`, `phases`, `segments`, `chevrons`, `cards`, `breadcrumb`, `rail`, `status`, `bar`, or `tiles` to change the navigation presentation. The default is `default`; chevrons and phases use the horizontal orientation. Set `chevronStyle` to `filled`, `outline`, `minimal`, or `pipeline` to vary the chevron treatment. Appearance does not change selection, validation, or panel state. Enable `showProgress` for a progress bar counting completed steps, and supply a localized `progressLabel` when the workflow label alone is not descriptive enough.

Set `indicatorStyle="outlined"` for a ring around step indicators, such as on a delivery or freight route. The default `solid` style uses smaller, simple markers; keyboard focus remains visible in both styles.

Set `scrollable` with `orientation="horizontal"` for long step lists. The list retains readable step widths and scrolls within the navigation area.

On narrow containers, horizontal navigation also scrolls automatically to keep labels readable, except for card, tile and indicator-only layouts. The current step is kept visible inside the navigation when progress or its size changes.

For horizontal route tracking, each step can provide a localized `leading` label such as an arrival time; it is displayed above the track and included in the step's accessible name.

Set `hideLabels` for a compact indicator-only navigation. Step labels remain available to assistive technology; provide the current step's title and instructions in its panel.

Set `labelPlacement="inline"` with horizontal default or dot navigation to place titles beside their indicators. The default is `stacked`.

Set `progressAppearance="segments"` with `showProgress` to display one segment per step and a completed count. The native progress bar retains its accessible label and value.

Choose `connector="solid"`, `"dashed"`, `"dotted"`, or `"none"` for the track between steps. Dotted connectors use round, spaced markers in horizontal and vertical layouts. Set `keepIconOnComplete` on an individual step to retain its supplied `icon` in the completed state; otherwise completed steps show a check mark.

In default and dot presentations, `connectorMarker` on a step displays decorative content on its outgoing connector. Framework adapters also accept the `stepConnectorMarker` scoped slot or render prop. Provide the equivalent meaningful status in the step's localized text.

Completed steps and connectors use the theme accent by default. Set the inherited CSS variables `--rv-stepper-complete-color`, `--rv-stepper-complete-foreground` and `--rv-stepper-complete-text` to opt into another completion palette; choose foreground and text colors with suitable contrast for the active theme. `--rv-stepper-card-current-background` and `--rv-stepper-card-current-foreground` customize the active card colors. `--rv-stepper-marker-size` and `--rv-stepper-marker-inset` customize the marker geometry; chevron keycaps and bar indicators retain their own sizing.

Each `WorkflowStep` can provide localized `status` text, a `statusTone` (`neutral`, `success`, `warning`, or `danger`), and an optional `completed` boolean to override the inferred completion state for non-linear workflows. The status text communicates meaning alongside its color. The active step remains current even when its `completed` flag is set. `loading` displays an indicator on the current step without blocking navigation. `busy` also displays it and prevents navigation. Both announce `busyLabel`.

For segmented navigation, a step can set `accent` to `accent`, `success`, `warning`, or `danger`. Selected and completed segments use a stronger shade. Set `segmentPosition` to `start` (the default) or `end` to place the lines above or below each step.

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop               | Type                                                                                                                           | Required | Description                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------- |
| `onSelectionAnimationEnd` | `((details: StepperChangeDetails) => void) \| undefined` | No | Called when a selection animation finishes; not emitted for cancelled or skipped motion. |
| `label`            | `string`                                                                                                                       | Yes      | Accessible label for the workflow.                                                  |
| `steps`            | `readonly WorkflowStep[]`                                                                                                      | Yes      | Steps in display order. The list determines the step count.                         |
| `value`            | `string \| undefined`                                                                                                          | No       | Controlled ID of the active step. Without a callback, renders read-only indicators. |
| `onValueChange`    | `((id: string) => void) \| undefined`                                                                                          | No       | Called when an enabled step is selected by ID.                                      |
| `step`             | `number \| undefined`                                                                                                          | No       | Controlled zero-based index. Use the step count to indicate completion.             |
| `defaultStep`      | `number \| undefined`                                                                                                          | No       | Initial zero-based index for uncontrolled use.                                      |
| `onStepChange`     | `((details: StepperChangeDetails) => void) \| undefined`                                                                       | No       | Called with the new zero-based index, including completion.                         |
| `orientation`      | `"auto" \| "horizontal" \| "vertical" \| undefined`                                                                            | No       | Explicit horizontal or vertical layout. Auto stacks at narrow widths.               |
| `appearance` | `"default" \| "dots" \| "phases" \| "segments" \| "chevrons" \| "cards" \| "breadcrumb" \| "rail" \| "status" \| "bar" \| "tiles"` | No | Navigation presentation; defaults to `default`. |
| `indicatorStyle` | `"solid" \| "outlined"` | No | Indicator treatment; defaults to `solid`. |
| `chevronStyle` | `"filled" \| "outline" \| "minimal" \| "pipeline"` | No | Chevron treatment; defaults to `filled`. |
| `segmentPosition` | `"start" \| "end"` | No | Position of segmented navigation lines; defaults to `start`. |
| `showProgress` | `boolean` | No | Show completed-step progress. |
| `progressAppearance` | `"bar" \| "segments"` | No | Display progress as a bar or one segment per step. |
| `progressLabel` | `string` | No | Accessible label for the progress bar. |
| `hideLabels` | `boolean` | No | Hide visible labels while retaining accessible names. |
| `labelPlacement` | `"stacked" \| "inline"` | No | Position labels beside or below horizontal default or dot indicators. |
| `scrollable` | `boolean` | No | Allow horizontal step navigation to scroll. |
| `connector` | `"solid" \| "dashed" \| "dotted" \| "none"` | No | Presentation of the connector between steps. |
| `layout`           | `"standard" \| "accordion" \| undefined`                                                                                       | No       | Show one inline disclosure panel at a time in a vertical list.                      |
| `dir`              | `"ltr" \| "rtl" \| undefined`                                                                                                  | No       | Override the inherited text direction.                                              |
| `id`               | `string \| undefined`                                                                                                          | No       | Optional DOM identifier for the stepper.                                            |
| `ids`              | `{ root?: string; list?: string; triggerId?: (index: number) => string; contentId?: (index: number) => string; } \| undefined` | No       | Override root, list, trigger or panel DOM IDs.                                      |
| `linear`           | `boolean \| undefined`                                                                                                         | No       | Require Back and Next navigation instead of direct step activation.                 |
| `busy`             | `boolean \| undefined`                                                                                                         | No       | Prevent navigation while work is in progress.                                       |
| `loading` | `boolean` | No | Show loading on the current step without blocking navigation. |
| `busyLabel`        | `string \| undefined`                                                                                                          | No       | Localized accessible busy text for the current step.                                |
| `isStepSkippable`  | `((index: number) => boolean) \| undefined`                                                                                    | No       | Optional steps may be bypassed when navigating with Back and Next.                  |
| `isStepValid`      | `((index: number) => boolean) \| undefined`                                                                                    | No       | Check the active step before moving forward.                                        |
| `onStepInvalid`    | `((details: StepperInvalidDetails) => void) \| undefined`                                                                      | No       | Called when validation blocks a forward action.                                     |
| `onStepComplete`   | `(() => void) \| undefined`                                                                                                    | No       | Called when the workflow reaches the completion state.                              |
| `completedContent` | `ComponentChildren`                                                                                                            | No       | Completion panel displayed after the final step.                                    |
| `completedLabel`   | `string \| undefined`                                                                                                          | No       | Localized status announced for completed steps.                                     |
| `previousLabel`    | `string \| undefined`                                                                                                          | No       | Localized label for the optional Back button.                                       |
| `nextLabel`        | `string \| undefined`                                                                                                          | No       | Localized label for the optional Next button.                                       |
| `preset`           | `ClassPreset \| undefined`                                                                                                     | No       | Optional presentation preset.                                                       |
| `className`        | `string \| undefined`                                                                                                          | No       | Additional root class names.                                                        |

## Selection timing

Change callbacks run immediately and remain the source of truth for controlled state. `onSelectionAnimationEnd` is an optional notification for visual follow-up work; it fires only when a selection animation actually finishes. It does not fire for reduced motion, skipped or cancelled animations, superseded selections, or an unmounted control. Do not use it as the only place for required business logic.

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `completedContent` | None |
| `stepIcon` | `step: WorkflowStep`, `index: number` |
| `stepConnectorMarker` | `step: WorkflowStep`, `index: number` |
| `stepContent` | `step: WorkflowStep`, `index: number` |
| `stepDetails` | `step: WorkflowStep`, `index: number` |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.

## Layout and state

Use `orientation="horizontal"`, `orientation="vertical"`, or the default responsive layout. Set `dir="rtl"` or inherit writing direction. Horizontal arrows follow writing direction and vertical arrows use Up and Down. Home and End move to the first and last enabled trigger. Arrow keys move focus. Enter and Space activate the focused step.

For a wizard, use `defaultStep` or controlled `step` and `onStepChange`. The number of `steps` determines the count. A step index equal to that count displays `completedContent`. Step content stays mounted while hidden. Pass localized `previousLabel` and `nextLabel` to render shared navigation buttons.

Existing ID-based consumers can continue using `value` with `onValueChange`. When omitted, the component owns its index. Use indexed state for a controlled workflow with a completion panel.

Use `linear` to restrict navigation to Back and Next. `isStepValid` checks forward moves and `onStepInvalid` lets the application surface errors. `isStepSkippable` bypasses optional steps during sequential navigation. Use `busy` to prevent navigation during asynchronous work. Each step can override its marker with a decorative icon and provide a separate title and description.

The list, indicator, title, description, panels and actions are exposed as CSS parts. Revo UI uses an array of step definitions in place of a compound component hierarchy.

## Accordion checklist

Set `layout="accordion"` to place each panel below its vertical step heading. The current step opens when progress changes. Users can open another heading to inspect it while the current step stays marked. The inline Back and Next buttons change progress and focus the new current step.

See the [Stepper examples](https://ui.rv-grid.com/components/stepper/) for a checklist, a validated workspace setup, and left-to-right and right-to-left navigation.
