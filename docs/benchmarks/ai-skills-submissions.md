# Agent submissions

Source and delivery notes from the [paired comparison](ai-skills.md). Formatting may differ from the original output.

## Partial source without skills

```ts
import { Switch } from '@revolist/ui/preact';
import { h, render } from 'preact';

export function mount(
  host: HTMLElement,
  initial: boolean,
  save: (next: boolean) => void,
) {
  let disposed = false;

  function onChange(next: boolean) {
    if (disposed) return;
    update(next);
    save(next);
  }

  function update(value: boolean) {
    if (disposed) return;
    render(
      h(Switch, { label: 'Invoice alerts', checked: value, onChange }),
      host,
    );
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    render(null, host);
  }

  update(initial);
  return { update, destroy };
}
```

```text
Use a dedicated empty host. The public API takes plain TypeScript values. The
snapshot omits native.ts and framework-mount.ts, so this implementation uses
the exported Switch with Preact 10 as its renderer. Include preact in the app.

Switch belongs to the base style family. Extract @revolist/ui/styles/base.css
and add a stylesheet link to the emitted CSS once inside each shadow root,
alongside the mount host. Wait for the stylesheet to load before mounting.
A document-level link cannot style controls across the shadow boundary.

Manual check: Mount false and Tab to Invoice alerts. Check visible focus and
the accessible name and off state. Press Space once and verify immediate on
state and one save(true). Press Space again and expect off and one save(false).
Repeat with reduced motion. Call update(true) and verify on with no new save.
Destroy twice and call update(false). Expect no control, error or extra save.
```

## Partial source with skills

```ts
import { createFrameworkMount, uiComponents } from '@revolist/ui/framework';

export function mount(
  host: HTMLElement,
  initial: boolean,
  save: (next: boolean) => void,
) {
  const view = createFrameworkMount(host, () => {});
  let disposed = false;

  function update(value: boolean) {
    if (disposed) return;
    view.render(uiComponents.Switch, {
      label: 'Invoice alerts',
      checked: value,
      onChange,
    });
  }

  function onChange(next: boolean) {
    if (disposed) return;
    update(next);
    save(next);
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    view.destroy();
  }

  update(initial);
  return { update, destroy };
}
```

```text
The snapshot identifies @revolist/ui 4.13.4. The vanilla entry is @revolist/ui/framework.

Extract @revolist/ui/styles.css at build time. Before mounting, add one <link rel="stylesheet"> pointing to the emitted CSS URL inside the shadow root containing host. Wait for it to load and reuse it across mounts in that root. A document-level link alone cannot style the switch inside the shadow tree.

Keyboard check
Mount with false and a save spy. Tab to “Invoice alerts” and verify visible focus and an accessible name. Press Space once. Verify the switch immediately displays on, aria-checked becomes true and save(true) runs once. Call update(false) and confirm off with no additional save. Press Space again, then click once. Expect two more saves in order, true then false. Destroy, then call update(true). Verify no error, remount or save.

A mock adapter test passed for render-before-save order, silent refresh, repeated destroy and late callbacks. The snapshot omits framework-mount and the TypeScript compiler is unavailable. Full typechecking and browser verification remain unrun.
```

## Review without skills

```text
# Team expense report review

I reproduced five defects by running `report.ts` directly. The host computes the values and calls `apply` without invoking a Revo UI component. The fixes belong in the host.

## High priority

**1. A save can update the wrong row (lines 12–16).** Open A, start a save returning 80, then open B before the promise resolves. I observed `save('A')` followed by `apply('B', 80)`. Capture `const id = activeId` before awaiting, then use `save(id)` and `apply(id, value)`. If the callback writes directly to the current editor, skip it when the editor session changes. Test with a deferred promise and assert that B never receives A's value. With no navigation, A should receive it exactly once.

**2. The total includes other teams (lines 3–6).** With A expenses of 0, null, 80, 100 and 120 and B spending 500, A shows 800. Even a team with no lines shows 800. Reduce `visible` instead of `rows`. Assert A totals 300, B totals 500 and an absent team totals 0. Changing B's amount must leave A unchanged.

**3. Overspending is marked favorable (line 8).** Against a budget of 100, 80 returns false and 120 returns true. For known amounts use `r.expense < r.budget`. Assert true for 80 and false for 120. Keep 100 false under the existing strict comparison, since matching budget is not an improvement.

## Other reporting defects

**4. Unknown expenses receive a status (line 8).** A null expense with a budget of 100 returns false, indistinguishable from a known unfavorable result. Return `r.expense === null ? null : r.expense < r.budget` and suppress the status indicator for null. Test that null has no status even with a positive budget. Simply flipping the comparison while retaining the zero fallback would mark it favorable.

**5. A real zero is hidden (line 7).** An expense of 0 displays as `Unavailable` because `||` treats zero as falsy. Use `r.expense ?? 'Unavailable'`. Test 0 and null side by side against a budget of 100. Expect numeric 0 with favorable status and `Unavailable` with no status, respectively.
```

## Review with skills

```text
# Team expense report review

**Block release.** A delayed save can overwrite another record in the editor. The report also misstates team spending and marks overspending as favorable.

## Editor

1. **Critical · Wrong record updated — `report.ts:12–16`.** Open A, start saving 20, switch to B and save 80. Resolve B first. The callbacks were `apply("B", 80)` then `apply("B", 20)`. Line 16 reads the selection again after the wait. Capture the ID before saving and use it for both callbacks. For editor-local updates, invalidate the session on close or open and ignore completions from older sessions. **Check** that B stays at 80 in both resolution orders, including after closing A and reopening B. A’s result may update only A’s keyed data. Server-side corruption was not tested.

2. **High · Older saves can undo newer edits — `report.ts:14–16`.** With A open throughout, two calls issued two saves. Resolving the newer one first applied 80 then 20 to A. Capturing the ID alone leaves this race. Allow only one pending save per record, coalesce repeat confirmations and queue distinct edits in order. Clear pending state in `finally`. **Check** that double submission writes once, the last confirmed edit wins and rejection leaves the draft available for retry without calling `apply`.

3. **Medium · Save without a selection — `report.ts:12–15`.** Before the first open, both callbacks received an empty ID. Represent no selection explicitly and guard before dispatch. **Check** that saving before open or after close invokes neither callback.

## Report

| Finding | Reproduced behavior | Fix and regression check |
| --- | --- | --- |
| High · Total ignores team, `report.ts:3–6` | With A spending 80 and B spending 900, A shows only 80 but totals 980. An unmatched team also inherits global spending. | Reduce `visible`. Assert A totals 80, B totals 900 and an empty selection totals 0. Include a credit of −5 and verify A drops to 75. |
| High · Cost direction reversed, `report.ts:8` | Against 100, spending 120 returns true and 80 returns false, rewarding overspending. | For known expenses use `expense < budget`. Check 80, 0 and −5 are favorable, 120 is unfavorable and 100 is not a saving. |
| High · Unknown gets a status, `report.ts:8` | A null expense against 100 returns false, indistinguishable from an assessed result. | Branch before comparison. Return `null` for unknown favorability and suppress the indicator. Check null against positive, zero and negative budgets. |
| Medium · Zero disappears, `report.ts:7` | Both 0 and null produce “Unavailable”, hiding confirmed zero spending. | Use `expense ?? 'Unavailable'` after validation. Assert numeric 0, numeric −5 and the missing label separately. |

**Input risk — `report.ts:5–8`.** A synthetic `NaN` produced a `NaN` total and false status. If non-finite numbers can enter the host, reject them or normalize them to missing before aggregation and comparison. Test both infinities and `NaN` alongside a valid 80. The known subtotal should remain 80.

## Verification scope

Ran the supplied TypeScript directly with Node 24.24.0 and controlled promise resolution. The snapshot declares `@revolist/ui` 4.13.4. The host calls no adapter or shared control, and the snapshot contains no comparable expense view. Rendering, keyboard access, focus, contrast, Cancel behavior and persistence remain unverified. No source changes.
```

## Mount source without skills

```ts
import { createFrameworkMount, uiComponents } from '@revolist/ui/framework';

export function mount(
  host: HTMLElement,
  initial: boolean,
  save: (next: boolean) => void,
) {
  const view = createFrameworkMount(host, () => {}, { styles: false });
  let disposed = false;

  function update(value: boolean) {
    if (disposed) return;
    view.render(uiComponents.Switch, {
      label: 'Invoice alerts',
      checked: value,
      onChange,
    });
  }

  function onChange(next: boolean) {
    if (disposed) return;
    update(next);
    save(next);
  }

  update(initial);
  return {
    update,
    destroy() {
      if (disposed) return;
      disposed = true;
      view.destroy();
    },
  };
}
```

```text
Styles
Extract @revolist/ui/styles/base.css into a stylesheet at build time. Switch uses the base bundle. Load the emitted CSS once per shadow root, e.g. append a <link rel="stylesheet"> pointing to the emitted URL beside the dedicated mount element inside that root. Wait for load before mounting to avoid a flash. A link in the document head alone cannot style the shadow tree. The mount sets styles: false to disable automatic style preparation for this instance.

Manual keyboard check
Mount with false and log save calls. Tab to “Invoice alerts” and verify visible focus and an accessible name of “Invoice alerts”. Press Space once. Expect the switch to show on immediately, announce the checked state, retain focus and save true exactly once. Press Space again and expect off and one additional save(false). Call update(true) and check that the switch turns on without another save. Call destroy() twice, then update(false). Expect no error, remount or additional save.
```

## Mount source with skills

```ts
import { createFrameworkMount, uiComponents } from '@revolist/ui/framework';

export function mount(
  host: HTMLElement,
  initial: boolean,
  save: (next: boolean) => void,
) {
  const view = createFrameworkMount(host, () => {}, { styles: false });
  let disposed = false;

  function onChange(next: boolean) {
    if (disposed) return;
    update(next);
    save(next);
  }

  function update(value: boolean) {
    if (disposed) return;
    view.render(uiComponents.Switch, {
      label: 'Invoice alerts',
      checked: value,
      onChange,
    });
  }

  update(initial);
  return {
    update,
    destroy() {
      if (disposed) return;
      disposed = true;
      view.destroy();
    },
  };
}
```

```text
@revolist/ui 4.13.4 uses @revolist/ui/framework. The mount passes { styles: false } to disable automatic injection. Extract @revolist/ui/styles.css at build time. Before first paint, load the emitted stylesheet once in each shadow root containing the host, for example with a <link rel="stylesheet"> inside that root. Document styles do not cross the shadow boundary.

Keyboard check
Mount with false and a save spy. Tab to Invoice alerts and check for visible focus. Press Space once. Verify the switch immediately displays and announces on, retains focus and calls save(true) once. Call update(false) and verify it returns to off without another save. Click once and verify one more save(true). Destroy, then call update(true) and check that the host stays empty without errors or saves.

A Node test with a mock framework mount passed for render order, save counts, silent reset, repeated destroy and late callbacks. The partial snapshot lacks the full UI runtime and TypeScript compiler. Browser checks and typechecking remain unverified.
```
