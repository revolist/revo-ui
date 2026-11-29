# AiMessageContent

Presentation for messages, prompts, suggestions, reasoning, tasks, action state and result summaries. Applications provide the model and tools.

[Live examples and formatted usage](https://ui.rv-grid.com/components/ai-assistant/) · [Component index](../../README.md#complete-component-reference)

Preact: `import { AiMessageContent } from '@revolist/ui/preact'`

React: `import { AiMessageContent } from '@revolist/ui/react'`

Vue: `import { AiMessageContent } from '@revolist/ui/vue'`

Angular/Svelte: pass `component="AiMessageContent"` to the framework's `UiComponent` host. See the [framework guides](https://ui.rv-grid.com/frameworks/) for state, callbacks and slots.

## Props

The table lists library-declared props. Standard inherited HTML attributes are omitted to keep the reference focused. Callback and generic types follow the installed package declarations.

| Prop           | Type                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Required | Description |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- |
| `children`     | `ComponentChildren`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | No       |             |
| `className`    | `string \| undefined`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | No       |             |
| `translations` | `Partial<Record<"AI chat" \| "Clear chat" \| "Conversation messages" \| "Jump to latest" \| "You" \| "Assistant" \| "System" \| "Message actions" \| "Start a conversation" \| "Ask a question to get started." \| "Message" \| "Type a message…" \| "Working…" \| "Reasoning summary" \| "Pending" \| "Running" \| "Completed" \| "Failed" \| "Cancelled" \| "{seconds}s" \| "Data history" \| "Review changes" \| "Apply changes" \| "Cancel changes" \| "Undo data change" \| "Redo data change" \| "Ask AI to change this view" \| "Filter or sort your data…" \| "Send" \| "Stop" \| "Enter to send · Shift+Enter for a new line" \| "Suggested requests" \| "More" \| "Activity" \| "Collapse activity" \| "Expand activity" \| "AI view assistant" \| "View steps" \| "Clear all" \| "Restore the starting view" \| "Restore previous view" \| "Reset view" \| "The view changed manually. Start a new request to continue." \| "Remove request: {label}" \| "{count} step" \| "{count} steps" \| "{count} applied request" \| "{count} applied requests" \| "{count} matching rows", string>> \| undefined` | No       |             |

## Framework slots

Use React children or render props, Vue slots, Angular projected content or `rvUiSlot` templates, and Svelte snippets. See [framework content and slots](../framework-slots.md) for syntax and precedence. Static content slots receive no context.

| Slot | Context fields and types |
| --- | --- |
| `default` | None |

## Composition

Keep controlled values and side effects in your application. Use the matching framework adapter rather than passing another framework’s VNodes through Preact callbacks. The live page groups this control with related variants and composition helpers.

This reference is generated from the local `package` library source. Rebuild it with `node scripts/generate-api.mjs`.
