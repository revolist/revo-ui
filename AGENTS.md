# Revo UI contributor guide

Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup and checks and
[OWNERSHIP.md](OWNERSHIP.md) for component boundaries.

## Source and dependencies

- `package/` owns shared components, native controllers and framework adapters.
- `internal/` owns date and chart utilities bundled into the public package.
- `src/` owns the gallery; `examples/` contains integration starters.
- Use pnpm and the Node version required by the repository. Keep shared UI
  independent of RevoGrid and commercial product logic.
- The root manifest owns public entry points. Preserve exported names and
  types unless changing the API deliberately.
- Do not edit generated framework entry points, component wrappers, API pages,
  palettes or build output by hand. Change their owner and run the existing
  generator or build.

## Code style

- Match nearby code and the existing Prettier configuration.
- Use short local names that describe the domain. Do not repeat the enclosing
  component or module name in each variable.
- Prefer direct control flow. Extract helpers for a real operation, invariant or
  repeated implementation, not just to make a function look shorter.
- Keep controlled values, callbacks and domain validation with the host.
  Preserve focus, keyboard behavior, accessibility, cancellation, portal
  ownership and cleanup across adapters.
- Keep necessary validation at public boundaries. Do not remove guards or
  measured performance optimizations for cosmetic reasons.
- Comment decisions, invariants and workarounds. Do not narrate the code or
  duplicate parameter types. Keep meaningful public API documentation.
- Avoid unrelated formatting changes, dependency churn and speculative options.

## Documentation style

- Start with the component's purpose, installation or import, and a working
  example. Write for developers, using concrete behavior and limitations.
- Use sentence-case headings and direct prose. Avoid marketing filler, repeated
  summaries, gratuitous emphasis and large tables that do not aid comparison.
- Maintain one canonical explanation for common contracts; link to it from
  other pages. Preserve public anchors, framework distinctions, accessibility
  and compatibility guidance.
- Verify examples against public exports and source. Do not claim release
  availability, benchmark results or framework support without evidence.
- Keep maintainers' records separate from consumer documentation. Preserve
  licenses, third-party notices and qualification evidence.

## Verification

Run the smallest relevant existing tests and include the actual results.
Use `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm test:docs`,
`pnpm test:api` and `pnpm check:framework-components` as appropriate.
Use the browser fixtures for behavior involving layout, keyboard, mouse, focus
or lifecycle. Do not add tests just to lock incidental styling or wording.
Report any checks that could not be run.
