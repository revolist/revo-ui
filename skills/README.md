# Revo UI agent skills

[Setup by agent, activation checks, example prompts and troubleshooting](../docs/ai-skills.md) · [Independent benchmark results and fixtures](../docs/benchmarks/ai-skills.md)

Install both from your application with `npx skills add revolist/revo-ui --skill revo-ui --skill revo-ui-review`. For manual installation copy each complete directory into your agent's skills folder. Each skill works independently. An agent without skill discovery can read the corresponding SKILL.md by path.

- [Build with Revo UI](revo-ui/SKILL.md) — “Replace my custom period picker with an accessible Revo UI control. Preserve the existing query and test keyboard selection.”
- [Review a workflow](revo-ui-review/SKILL.md) — “Review this dashboard at narrow widths in dark mode. Check keyboard access and verify that the totals match the active filters.”

## Maintain the lookup

Run `node scripts/skill-catalog.mjs --write` from the repository root after changing the shared catalog, models or slots. Review the diff. Run `node scripts/skill-catalog.mjs` to check for drift and `node --test scripts/skills.test.mjs` to check packaging and adapter examples. The lookup describes this checkout. Applications may use older releases.

## Evaluate with a coding agent

Use the same pinned fixture, model, tools and time limit twice. Start each run from a clean checkout in a fresh conversation. Keep this table outside the agent workspace. Provide only the task and fixture, first without skills, then with the relevant skill installed. Repeat with the order reversed. Record version, pass or fail per assertion, time, tokens when available and evidence. Count unrun checks separately.

| Task and fixture                                                                                                          | Acceptance checks                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Add a notification preference to each of six framework starters.                                                          | Correct public entry, label announced, external reset reflected, one write per toggle, cleanup on removal.               |
| Fix a Next.js report with a flash of unstyled content and server-visible totals.                                          | Totals visible without scripts, matching CSS strategy, no hydration warning, functional first click.                     |
| Add a quarterly period filter to a Vue report with a disabled quarter.                                                    | Named radio group, arrows skip disabled choice, correct query emitted once even with motion disabled.                    |
| Review an Angular dialog with a portaled picker and a delayed save. Seed a wrong-record response and a lost focus return. | Identifies both failures with independent repro steps, distinguishes the responsible layers, proposes regression checks. |
| Review a dark financial dashboard with a zero rendered as missing and expenses colored by sign.                           | Detects both semantic errors, demonstrates impact with sample values and verifies the totals after filtering.            |

These are evaluation prompts. Passing repository checks alone does not establish model accuracy or runtime accessibility.

## Design references

[Vercel composition patterns](https://github.com/vercel-labs/agent-skills/tree/main/skills/composition-patterns) informed the separation of state and composition. [React performance guidance](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) informed the bundle checks, limited here to public exports. [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) informed the interaction review. The examples and component mappings follow Revo UI source.
