# Revo UI agent comparison

On 26 December 2026 six fresh agents worked in three pairs. Every implementation passed the behavioral checks. Both reviewers found all five seeded defects. This sample establishes a baseline. It cannot establish a speed or accuracy advantage.

| Task                                  | Without skills         | With skills            | Observed difference                                                                                                           |
| ------------------------------------- | ---------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Invoice alerts, partial source        | 37 s, 2/2 browser runs | 32 s, 2/2 browser runs | Direct Preact renderer vs framework mount. The assisted version retained automatic style preparation alongside extracted CSS. |
| Expense report review                 | 33 s, 5/5 seeded       | 48 s, 5/5 seeded       | The assisted review also demonstrated out-of-order saves on one record and saving before selection.                           |
| Invoice alerts, mount source included | 27 s, 2/2 browser runs | 29 s, 2/2 browser runs | Both used the framework mount and disabled automatic style preparation.                                                       |

[Inspect the submissions](ai-skills-submissions.md). Times are whole seconds from the first to last shell timestamp inside each task. They exclude agent startup and independent browser replay. Concurrent execution and scheduling affect them. Token counts and the exact model build were unavailable. All agents inherited the same default Codex model, with no conversation history. The reviewer comparison was scored manually with the conditions visible.

## Repeat the experiment

Use [d6e9d1a](https://github.com/revolist/revo-ui/commit/d6e9d1ac3310e9774757031a2d4b0c2cb98be141) for the initial source and skills. The manifest declares 4.13.4. This is a partial source exercise, separate from testing the published package.

1. Copy package.json and the following files from package/ into each task directory, preserving relative paths. Provide only shell access within that directory. Use a new agent per submission and a 100 second budget. Keep these notes and the other submissions out of view.
2. Give both agents the same task below. Only the assisted agent receives the skills directory and the instruction to read and apply the relevant SKILL.md. Start the unassisted agent first for the initial implementation. Reverse the order for the review and second implementation.
3. For the second implementation include package/framework-mount.ts in both directories and use the revised coding skill in this change. Both source access and guidance changed between rounds. Compare within each pair only.

```text
react.ts
vue.ts
framework.ts
switch/index.tsx
component-metadata.ts
preact.ts
svelte/Switch.svelte
svelte.ts
angular-components/switch.ts
angular-components/index.ts
component-catalog.ts
```

## Invoice alerts

```text
Write solution.ts exporting mount(host: HTMLElement, initial: boolean, save: (next:boolean)=>void) for a vanilla TypeScript billing preference labelled "Invoice alerts" using Revo UI Switch. Return {update(value:boolean), destroy()}. Show each toggle immediately and persist once. Parent refresh can reset silently. Tolerate a late refresh after disposal. In delivery.txt describe CSS for extracted styles inside a shadow root and a keyboard verification.
```

Replay each output in an open shadow root with normal and reduced motion. Check the accessible role and name, initial false, Tab then Space for true, parent update for false, click for true and Space for false. Expect saves of true, true, false. Destroy twice and call update(true). Check that the switch stays absent with no errors or extra saves.

Chromium 143.0.7499.0 ran all eight cases with Preact 10.29.8. The isolated bundle mapped the public entries to the source Switch and createFrameworkMount and a one-component catalog. The unused ButtonControl import had a throwing guard. The native switch renders a button directly. These runs verified DOM state and events. They did not verify extracted CSS appearance, package resolution or the complete gallery.

## Expense report

Supply the following task and report.ts. Score one point per correctly explained issue with a reproducer and regression check. The five issues are the unfiltered total, hidden zero, inverted expense direction, status for unknown values and a delayed response applied to the wrong record. Keep additional observations separate.

```text
Review report.ts, the host of a Revo UI team expense report and editor. Lower expenses are better. Unknown expenses have no status. Write review.md with concrete defects, examples, fixes and regression checks. Do not edit report.ts.
```

```ts
type Row = { id: string; team: string; expense: number | null; budget: number };
export function report(rows: Row[], team: string) {
  const visible = rows.filter((r) => r.team === team);
  return {
    total: rows.reduce((s, r) => s + (r.expense ?? 0), 0),
    lines: visible.map((r) => ({
      amount: r.expense || 'Unavailable',
      favorable: (r.expense ?? 0) - r.budget > 0,
    })),
  };
}
let activeId = '';
export function open(id: string) {
  activeId = id;
}
export async function saveDraft(
  save: (id: string) => Promise<number>,
  apply: (id: string, v: number) => void,
) {
  const value = await save(activeId);
  apply(activeId, value);
}
```
