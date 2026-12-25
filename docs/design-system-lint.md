# Design-system ownership checks

Revo UI owns reusable controls and styles. Applications own state, validation,
commands and domain layout. The opt-in ESLint rule reports ordinary native JSX
controls that could reuse the existing shared implementation. It does not
change component APIs, the regular lint/build pipeline, or runtime dependencies.

## Run on changed application files

In this repository, use the existing ESLint and TypeScript parser:

```sh
pnpm exec eslint --config eslint.design-system.config.mjs examples/ssr/nextjs/app/page.tsx
pnpm run test:design-system
```

The opt-in config covers hand-written `src/` and `examples/` JSX/TSX, not
shared implementation, generated files, or test fixtures. The `src/` gallery
uses Preact. The JSX starters under `examples/` use React. Run it on the files
being edited first; adoption of a whole directory is a separate policy decision.

### Agent workflow

1. Inspect [shared ownership](../OWNERSHIP.md) and the component API before
   creating a control.
2. Run the ownership check on changed application JSX. Use the recommended
   component and its documented props; preserve behavior, focus, accessible
   names, form semantics, keyboard handling and the application's state.
3. Run the relevant TypeScript and interaction tests. A lint pass does not
   prove accessibility, styling fidelity, or behavior.
4. If a truly specialized native control is required, use the narrowest
   justified ESLint exception with the interaction reason. Do not disable the
   rule across the project or introduce a wrapper just to evade it.

## What the first rule checks

`revo-ui/prefer-shared-controls` checks statically recognizable JSX:

| Existing markup                                                                    | Prefer                                                           |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Native `button type="button"` with an `onClick` action                             | `Button` with its existing variant and size                      |
| Native pressed button                                                              | `ToggleButton` with `pressed` and `onPressedChange`              |
| Native button with `role="switch"` and `aria-checked`                              | `Switch` with `checked`, `onChange` and a label                  |
| Direct native button groups with `tablist` / `tab` or `radiogroup` / `radio` roles | `SegmentedSwitch` with `role`, `value`, `options` and `onChange` |
| Explicitly labeled History group with direct Undo and Redo actions                 | Preact `HistoryControls`; React `ButtonGroup` and `SvgButton`    |

For example, the same count action can use the shared button:

```tsx
// Reported: the application recreates a standard action.
<button type="button" onClick={save}>
  Save
</button>;

// Use the shared component; keep the handler.
import { Button } from '@revolist/ui/react';

<Button type="button" variant="primary" onClick={save}>
  Save
</Button>;
```

History actions in Preact can use the existing dedicated owner, with no change
to the application's undo/redo stack:

```tsx
import { HistoryControls } from '@revolist/ui/history-controls';
import '@revolist/ui/styles.css';

<HistoryControls
  canUndo={undoCount > 0}
  canRedo={redoCount > 0}
  onUndo={undo}
  onRedo={redo}
/>;
```

The React adapter does not currently export `HistoryControls`. The diagnostic
recommends its available components instead of a Preact import.

Native submit/reset buttons, dynamically typed/spread controls, native radio
inputs, and specialized focus-owning triggers/options are intentionally left
alone. A literal mixed pressed state is not a binary toggle. Groups with
explicit orientation, labelled-by relationships or custom keyboard handlers,
and switches with focus or interaction attributes outside the shared API,
are not treated as ordinary shared compositions. The rule cannot infer the
runtime type of dynamic values or inspect the behavior of event handlers. A custom swatch or another specialized control can require a narrowly
documented exception. This is a conservative ownership guard, not a component
migration codemod; there are no automatic edits.

## Reuse in another repository

The dependency-free plugin source is
[`scripts/design-system-lint.mjs`](../scripts/design-system-lint.mjs). It uses
the host ESLint's AST and does not import the runtime UI library or Tailwind.
For now, use a reviewed local copy of that module in your project's tooling;
it is not a separately published npm package.

Register it in the existing ESLint block that already parses JSX/TSX. Scope it
to application files and choose the adapter used there:

```js
import revoUi from './tooling/design-system-lint.mjs';

export default [
  // Keep the existing parser and rules.
  {
    files: ['src/**/*.{jsx,tsx}'],
    plugins: { 'revo-ui': revoUi },
    rules: {
      'revo-ui/prefer-shared-controls': ['error', { adapter: 'react' }],
    },
  },
];
```

The rule accepts `react` (default) or `preact`. For JSX using Stencil
`h()`, Vue/Svelte/Angular templates, plain DOM construction, computed markup
and arbitrary CSS, this initial rule does not provide complete coverage. Do not
claim a clean lint result for syntax the configured parser does not expose.

## Why this differs from @shadcn/lint

The upstream [`no-restyle` rule](https://github.com/shadcn-ui/lint/blob/main/packages/lint/src/rules/no-restyle.ts)
uses a Tailwind class grammar, component contracts and project variants to
produce actionable diagnostics. The
[policy engine](https://github.com/shadcn-ui/lint/blob/main/packages/lint/src/rules/contracts.ts)
ties recognition to the project's theme and grammar; its
[messages](https://github.com/shadcn-ui/lint/blob/main/packages/lint/src/rules/messages.ts)
explain what to use instead. Revo UI uses CSS/Sass tokens, presets, semantic
components and framework adapters, so importing that Tailwind-specific engine
would not enforce Revo ownership.

Start with reuse of existing components. After measuring real violations and
exceptions, a separate rule could check literal appearance overrides against
explicit component contracts and `--rv-ui-*` tokens. It should keep application
layout and CSS custom-property customization legal, and only recommend imports
actually available in the chosen adapter. Add template-language visitors and
separate package distribution only when those workflows have tests. A JSX rule
cannot safely infer what an arbitrary CSS class changes or whether a native
control is necessary for an interaction.
