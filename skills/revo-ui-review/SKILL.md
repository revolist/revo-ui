---
name: revo-ui-review
description: Audit a Revo UI or @revolist/ui implementation, demo or pull request for design quality, accessibility, adapter bugs, dark mode, latency and regressions. Use for review, QA or visual polish requests involving controls, overlays, dashboards, timelines and AI workflows.
---

# Review a Revo UI workflow

Identify the user's decision and the shortest path to it. Trace one real record through the host, adapter, shared control and back. Check the installed version and compare against a nearby working view. For review-only requests, return findings without editing. When fixes are requested, reproduce the issue first and repeat the same check afterward.

## Check correctness before visual polish

1. **State and consequence.** Try zero, empty, missing and invalid values. Reverse the order of two responses, close during a save and reopen on another record. Verify record identity, pending state, error recovery and one write per confirmed action. Check that Cancel leaves persisted state unchanged.
2. **Input and focus.** Complete the path without a pointer. Check visible focus, label and role in the accessibility tree. Test keyboard activation, disabled options, Tab and Shift+Tab. For a modal with a nested picker, Escape should dismiss the top layer first and restore focus appropriately. Verify the next Escape and click outside separately.
3. **Ownership.** Review the declared model and callback payload. Vue v-model or Svelte binding plus a manual handler can repeat side effects. An Angular output can lose additional callback arguments. Inspect the host state after external reset and remount. Check for retained listeners and orphan portals.
4. **Perception.** Compare light and dark states including the overlay root. Measure contrast for text, focus and selected controls. Use a second cue alongside color. Test reduced motion, forced colors, 200% zoom, long translated content and the narrowest supported container. Capture the failure with the component open.

## Review the surface that changed

| Surface                   | Stress case                                           | Evidence to collect                                                                                                                                |
| ------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toolbar and filters       | Long active criteria and a narrow panel               | Primary action stays reachable, overflow has a name, clearing one chip leaves unrelated filters intact.                                            |
| Dense report              | Negative, zero and missing figures across two periods | Aligned numeric columns, units and period are explicit, totals reconcile after filtering. Distinguish favorable cost reductions from lost revenue. |
| Timeline                  | Scroll or resize during drag, then cancel             | Marker and label stay attached to the same record, the saved interval is unchanged, and keyboard users have an equivalent edit path.               |
| AI change preview         | A late response after switching views                 | Preview identifies affected records, apply is explicit, stale output cannot change the active view, failures preserve the draft.                   |
| Picker in a recycled cell | Scroll the trigger away and sort before selection     | Overlay closes or stays bound to its original owner. No update lands on the replacement row.                                                       |
| SSR page                  | Disable scripts, then hydrate and navigate twice      | Essential content survives, CSS arrives on time, the control mounts without mismatch and a single interaction emits once.                          |

## Refine the layout

Start with the dense, populated state. Put the subject, scope and main action together. Use existing type, spacing and surface tokens. Remove duplicate borders, repeated headings, decorative badges and cards that add no grouping. Allow truncation only where the full value remains discoverable by keyboard and touch. Keep high-frequency controls stable as counts and loading states change.

Compare a production build on the same data and viewport before making performance claims. Inspect JS and CSS together, lazy-load optional heavy tools where justified and trace repeated mounts during typing. Avoid layout animation on frequently updated rows. Confirm correctness without animation completion.

## Deliver findings

Lead with data loss or blocked actions, then access barriers and reproducible usability or performance problems. For each give a file and line or visible control, steps, observed behavior, user impact, smallest fix and regression check. Separate measurements, code-based risks and aesthetic suggestions. If clean, list what you exercised and what remains unverified. Never infer a keyboard pass from a screenshot.
