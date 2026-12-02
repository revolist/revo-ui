# Code style

Write code that another engineer can understand and change without tracing
unnecessary layers. Readability and correctness come before line count.

## Decompose by responsibility

- Keep one responsibility per module and one operation per function. A plugin
  or component coordinates events and state; delegate calculations, selection
  policy, transformations and validation to named, independently testable
  functions in the owning feature.
- Aim for 150–300 lines per implementation file and 15–40 lines per function.
  Split larger implementations by meaningful responsibilities: lifecycle,
  state, input normalization, calculation, presentation or effects. Keep
  related types, tests and implementation close together.
- Prefer an orchestration function that reads top to bottom. Separate the
  computation of a result from committing it to UI, stores or remote APIs.
  Preserve the existing order of side effects, async cancellation, identity,
  validation, and error handling.
- Extract a helper even if called once when it names a meaningful operation
  or isolates a difficult invariant. Do not extract trivial forwarding
  wrappers, split one cohesive operation merely to satisfy a metric, introduce
  an interface for every function, or add a new architectural layer without
  a concrete need.
- Avoid deep nesting, nested ternaries, long callback chains, large inline
  event handlers, giant switch bodies and multi-purpose boolean flags. Use
  guard clauses, named intermediate values and ordinary loops where they are
  clearer. Prefer data-driven dispatch when it expresses a real closed set
  of cases; do not build a generic framework for a single feature.
- Use concise domain names and consistent local vocabulary. Use verbs for
  functions, nouns for state, and positive boolean names. Prefer explicit
  types for public contracts; let TypeScript infer straightforward locals.
  Keep positional parameters few; use a typed options object for related
  settings when it improves the contract, not just to bypass the lint rule.
- Keep shared modules independent of their consumers. Reuse an existing owner
  before introducing new abstractions. Avoid circular imports and barrels
  that hide dependencies.
- Keep comments for invariants, trade-offs, browser workarounds and public
  API semantics. Remove comments that restate the code.

For example, a small workflow should expose its steps rather than burying
them in a long chain of callbacks:

```ts
function commitSelection(value: DateRange, options: CalendarOptions) {
  const error = validateSelection(value, options);

  if (error) {
    return error;
  }

  const next = normalizeSelection(value);
  options.onChange(next);
}
```

The example is illustrative, not a public Revo UI API.

## Readability budgets

ESLint reports these as warnings for hand-written JS/TS and JSX/TSX:

| Rule                                                    | Review threshold |
| ------------------------------------------------------- | ---------------: |
| Lines per file                                          |              350 |
| Lines per function                                      |               60 |
| Statements per function                                 |               25 |
| Function parameters                                     |                5 |
| Cyclomatic complexity (modified, one branch per switch) |               12 |
| Nested blocks                                           |                3 |
| Nested callbacks                                        |                3 |

Line counts exclude blank lines and comment-only lines. Other warnings cover
braces, nested and redundant ternaries, avoidable else blocks, multiple
assignments, `var`, and variables that can be `const`.

These are review signals, not instructions to mechanically shorten code.
Do not add new warnings without a concrete reason. Keep a cohesive algorithm
or measured hot path intact when splitting it would obscure invariants or
regress performance. Public callback signatures, framework lifecycle
contracts and declaration/catalog modules may need exceptions. Explain a
specific exception in review or with the narrowest justified lint disable;
never suppress a whole package to hide warnings.

Test size and complexity budgets are disabled to keep complete regression
scenarios together. Generated code, exact fixtures and separate repositories
are excluded from the style audit. Do not change their output by hand.

## Formatting

Prettier owns whitespace, wrapping and punctuation. Use two spaces, an
80-column print target, single quotes for JS/TS, double quotes for JSX
attributes, semicolons, trailing commas, and LF line endings. Short expressions
can stay on one line. Keep Markdown prose wrapping as authored; write short
paragraphs and sentence-case headings.

Both repositories pin Prettier and its Astro/Svelte plugins to the same
versions. The print width is a target, not a hard limit. Avoid fighting the formatter
with manual layout, unnecessary parentheses or formatter-ignore comments.
Do not introduce a second formatting engine through ESLint.

## Commands

Run from the repository root after installing the locked dependencies:

```sh
pnpm format:check
pnpm lint:style
pnpm test:style
```

Apply formatting only when deliberately requested:

```sh
pnpm format
```

For a focused change, for example:

```sh
pnpm exec prettier --write package/calendar
pnpm exec eslint --config eslint.config.mjs package/calendar
```

Use `--max-warnings 0` with the focused ESLint command when the selected files
are clean. Review any structural changes separately; `pnpm lint:style:fix`
applies only the ESLint rules that have automatic fixes. It does not decompose
large functions or files for you.

The explicit root ESLint config audits hand-written library code, internal
packages, framework adapters, gallery, examples and scripts. Keep `pnpm lint`
and `pnpm lint:svelte`; the audit does not replace type checks. Prettier formats
Vue, Svelte and Astro files; the JS/TS audit does not parse their embedded
scripts. Use framework checks and these coding standards for those scripts.

Named Angular and Svelte adapters, component-control entries, generated API
pages and palettes are generator-owned. Format or change their source owners,
not the generated output. `pnpm check:framework-components` and
`pnpm check:palettes` verify consistency. The hand-written Svelte Mount and
UiComponent hosts remain in formatting scope. No formatter or fix command is
part of an ordinary build.
