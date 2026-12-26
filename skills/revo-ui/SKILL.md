---
name: revo-ui
description: Build, migrate or debug interfaces with @revolist/ui (Revo UI) in React, Next.js, Vue, Nuxt, Angular, Svelte, Preact or vanilla TypeScript. Use for component discovery, model bindings, slots, presets, missing CSS, SSR and adapter lifecycle. Use revo-ui-review for a review-only request.
---

# Build with Revo UI

Start in the package that owns the view. Find an existing control on the same screen, the resolved version of `@revolist/ui`, the framework entry, CSS entry and state owner. Preserve the package manager and dependencies. For a new integration add `@revolist/ui` with that manager and verify peers.

## Choose a component

Search the [component lookup](references/catalog.md) for a name or callback. Read just the matching lines. The list is a source snapshot. Confirm public imports, required props, model types and slot arguments in the installed declarations. For example, `NumberInput` and `NumberStepper` use different callbacks. Never infer one from the other.

- **Filter a report** — start with SearchInput, FilterBar, DateRangePicker and ActionBar. Keep draft criteria separate from the applied query when Apply and Cancel exist.
- **Edit a record** — try Dialog, DialogForm, EditableDialogHeader and DialogActionFooter. Keep validation, permission checks, translations and save policy in the host.
- **Inspect metrics** — start with MetricPanel, MetricTile, LineChart, BarChart and Legend. Feed summaries and charts from the same filtered records. Keep zero, missing data and a failed fetch distinct.
- **Review a proposed change** — try AiPromptInput, AiChangePreview, AiActionStatus and AiResult. Keep command interpretation and execution in the host. A preview must leave the saved view unchanged.
- **Plan work** — compare TimeGrid, TimelineTrack and AssigneePicker. Keep time zone, scheduling constraints and persistence in the application. Check the actual product if grid or scheduler behavior is required.

For a custom composition, reuse the smallest suitable control and the adapter's slots. Keep workflow variants in explicit host compositions. Avoid duplicating an entire picker for a different trigger. Pass its supplied trigger props through so focus and keyboard handlers survive.

## Wire one interaction end to end

1. For plain TypeScript start with the public framework mount. Check its style option and teardown contract. Avoid adding a renderer dependency when the existing adapter fits. Use [the matching adapter example](references/adapters.md). Connect the current value and one update path. Check which callbacks receive a scalar, an object or additional arguments. Derive presentation from state. Keep rendering free of writes and subscriptions.
2. Follow [styles and server rendering](references/delivery.md) when adding an entry, changing appearance or diagnosing unstyled controls. Stay within the host's design system. Revo UI needs no new utility CSS framework.
3. Exercise keyboard and pointer input. Change the value, rerender from parent state, then reset it externally. Confirm one update per action and no write on cancellation. Check unmount and remount with an overlay open or a request pending.
4. Run the host typecheck and relevant tests. Report the installed version, entry, CSS strategy, observed result and unverified paths. If a feature is missing, show the version constraint and a supported fallback.

When editing Revo UI itself, read AGENTS.md and OWNERSHIP.md. Trace the shared implementation, component catalog, metadata and generated adapters. Fix the owning source, regenerate through the repository scripts and test the original adapter plus one other. Keep product dependencies outside shared UI.
