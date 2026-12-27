# AI Skills

Use `revo-ui` to build or debug a control. Use `revo-ui-review` to audit an existing screen without changing it. Both work with your project's installed version of `@revolist/ui`. The skills add instructions and examples to your coding agent. They do not install the component library or run inside your app.

## Install in your project

Run this from the repository where you want the agent to work. Choose your agent when prompted.

```sh
npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review
npx skills list
```

To install both skills for one agent, run its command from your project. To install only one skill, keep just its `--skill` argument.

### Codex setup

```sh
npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review -a codex
```

Check for both skill directories under `.agents/skills/`.

### Claude Code setup

```sh
npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review -a claude-code
```

Check for both skill directories under `.claude/skills/`.

### Cursor setup

```sh
npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review -a cursor
```

Check for both skill directories under `.agents/skills/`.

### GitHub Copilot setup

```sh
npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review -a github-copilot
```

Check for both skill directories under `.agents/skills/`.

### Windsurf setup

```sh
npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review -a windsurf
```

Check for both skill directories under `.agents/skills/`.

### Other agents

Append the agent flag to the general install command at the start of this section.

| Agent      | Flag            | Where to check in your project |
| ---------- | --------------- | ------------------------------ |
| Gemini CLI | `-a gemini-cli` | `.agents/skills/`              |
| OpenCode   | `-a opencode`   | `.agents/skills/`              |
| Cline      | `-a cline`      | `.agents/skills/`              |
| Roo Code   | `-a roo`        | `.agents/skills/`              |

For manual setup, copy the complete [coding](https://github.com/revolist/revo-ui/tree/main/skills/revo-ui) or [review](https://github.com/revolist/revo-ui/tree/main/skills/revo-ui-review) directory under the path above. Keep the references beside SKILL.md. If your client cannot discover skills, point it at that file explicitly.

## Verify activation

Check that the list includes both names. Start a fresh session in the project. In Codex try `$revo-ui`, in Claude Code try `/revo-ui`, or paste this request into any client.

```text
Use revo-ui. Do not edit files. Show the skill path you read and
the installed @revolist/ui version. Find Switch in the component
lookup, then cite the installed declaration for its change payload.
Tell me how to reset it without a second save.
```

Look for a skill invocation or file read in the agent trace. A correct answer alone cannot prove activation. Expect a boolean for Switch and a reset through the parent's checked value. If declarations are missing, have the agent report that gap. The [generated lookup](https://github.com/revolist/revo-ui/blob/main/skills/revo-ui/references/catalog.md) follows repository source and can differ from your release.

## Fix a double save

A billing screen writes twice when its change handler saves the value and a state watcher saves it again. A parent refresh also triggers the watcher. Give the agent a reproducible task.

```text
Use revo-ui in the React billing settings. Toggle Invoice alerts,
then reset it from the parent. Replace duplicate writes with one
save per user action. Keep the existing API and styles. Test Space,
click and an external reset. Report the observed save calls.
```

Before, both the effect and the handler write to the server.

```tsx
useEffect(() => save(checked), [checked, save]);
function change(next: boolean) {
  setChecked(next);
  save(next);
}
```

After, the parent owns the current value and only the user action calls save. The parent can pass a refreshed value or roll back a failed request without triggering another write.

```tsx
import { Switch } from '@revolist/ui/react';

type Props = {
  checked: boolean;
  setChecked: (value: boolean) => void;
  save: (value: boolean) => void;
};

export function InvoiceAlerts({ checked, setChecked, save }: Props) {
  function change(next: boolean) {
    setChecked(next);
    save(next);
  }

  return <Switch label="Invoice alerts" checked={checked} onChange={change} />;
}
```

Start off. Tab to Invoice alerts and press Space. Expect one save of true. Reset from the parent to false. The count stays at one. Click the switch and expect a second save of true. Repeat with reduced motion.

[See the Vue, Angular, Svelte, Preact and vanilla examples](https://github.com/revolist/revo-ui/blob/main/skills/revo-ui/references/adapters.md).

## Try a review

```text
Use revo-ui-review. Review our expense report without editing it.
Compare teams A and B. Try costs of 0, missing, 80 and 120 against
a budget of 100. Switch records during a save. Give me the file,
steps, observed result and a regression test for each defect.
Separate untested risks from reproduced failures.
```

For a keyboard review, try a nested picker.

```text
Use revo-ui-review on the order dialog. Open the date picker by
keyboard. Press Escape twice, checking focus after each press.
Repeat in dark mode at 200% zoom. Report what you could verify
and whether Cancel changed the saved date.
```

## Troubleshooting

| Symptom                       | Next check                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Listed but ignored            | Open the correct project in a new session. Ask the agent to read the installed SKILL.md by path. Check whether project skills are enabled.            |
| Unknown import or prop        | Resolve the version from the app workspace. Inspect its public exports and adapter declarations, including inherited props. Use a supported fallback. |
| Unstyled popup                | Inspect the actual portal root. Load extracted CSS in each shadow root that contains controls. See [stylesheet choices](bundle-size.md).              |
| Server HTML lacks totals      | Keep initial values in server markup and isolate the interactive control. See [server rendering](ssr.md).                                             |
| The agent edits during review | Start a review-only session, select revo-ui-review and restrict the session to read-only tools where available.                                       |

## Update or remove

Check for local edits before updating. Review changes to skill folders and the project lockfile with your team.

```sh
npx skills check revo-ui revo-ui-review -p
npx skills update revo-ui revo-ui-review -p
```

To remove the project skills, run the following and check the list again. For manual installs, remove only the folders you copied.

```sh
npx skills remove revo-ui revo-ui-review
npx skills list
```

[Read the independent agent comparison and its limitations](https://github.com/revolist/revo-ui/blob/main/docs/benchmarks/ai-skills.md).
