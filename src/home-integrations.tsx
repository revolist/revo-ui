import { Button } from '@revolist/ui/preact';
import { FrameworkLogo } from './framework-logos';
import { frameworkHref, siteHref } from './routing';
import codex from './assets/agents/codex.svg';
import claude from './assets/agents/claude.svg';
import cursor from './assets/agents/cursor.svg';
import copilot from './assets/agents/githubcopilot.svg';
import windsurf from './assets/agents/windsurf.svg';

const frameworks = [
  ['React', 'Named components, React state, and callbacks.'],
  ['Vue', 'Vue components, events, and slots.'],
  ['Angular', 'Standalone host with props and events.'],
  ['Svelte', 'Svelte 5 host with reactive props and snippets.'],
  ['Preact', 'Direct components with Preact hooks.'],
  ['Vanilla TypeScript', 'Mount, update, and dispose in the DOM.'],
];

// Marks from @lobehub/icons-static-svg 1.107.0 (MIT).
const agents = [
  ['Codex', 'codex', 'Use typed adapters', codex],
  ['Claude Code', 'claude-code', 'Debug from the terminal', claude],
  ['Cursor', 'cursor', 'Compose UI in your editor', cursor],
  ['GitHub Copilot', 'github-copilot', 'Review component usage', copilot],
  ['Windsurf', 'windsurf', 'Refine existing screens', windsurf],
];

export function HomeFrameworks() {
  return (
    <section
      id="frameworks"
      class="home-integrations home-frameworks"
      aria-labelledby="home-frameworks-title"
    >
      <div class="home-integration-heading">
        <div>
          <h2 id="home-frameworks-title">Fits the stack you already use.</h2>
          <p>Use the same Revo UI components across six framework adapters.</p>
        </div>
        <Button rounded href={siteHref('frameworks/')}>
          Explore framework guides <span aria-hidden="true">→</span>
        </Button>
      </div>
      <div class="home-framework-grid">
        {frameworks.map(([name, description]) => (
          <Button
            key={name}
            className="home-framework-card"
            href={frameworkHref(name.toLowerCase().replaceAll(' ', '-'))}
          >
            <span class="home-integration-label">
              <strong>{name}</strong>
              <span>{description}</span>
            </span>
            <span class="home-integration-mark" aria-hidden="true">
              <FrameworkLogo name={name} />
            </span>
            <span class="home-integration-arrow" aria-hidden="true">
              →
            </span>
          </Button>
        ))}
      </div>
    </section>
  );
}

export function HomeAiSkills() {
  return (
    <section class="home-integrations" aria-labelledby="home-ai-skills-title">
      <div class="home-integration-heading">
        <div>
          <h2 id="home-ai-skills-title">
            Revo UI skills for your coding agent
          </h2>
          <p>
            Install the coding and review skills to help your agent build,
            debug, and audit UI with your project’s version of Revo UI.
          </p>
        </div>
        <Button
          rounded
          href={`${frameworkHref('ai-skills')}#install-in-your-project`}
        >
          Set up AI skills <span aria-hidden="true">→</span>
        </Button>
      </div>
      <ul class="home-agent-grid" role="list">
        {agents.map(([name, client, description, mark]) => (
          <li key={client}>
            <Button
              className="home-agent-card"
              href={`${frameworkHref('ai-skills')}#${client}-setup`}
            >
              <span class="home-integration-label">
                <strong>{name}</strong>
                <span>{description}</span>
              </span>
              <span class="home-integration-mark" aria-hidden="true">
                <img src={mark} alt="" width="44" height="44" />
              </span>
              <span class="home-integration-arrow" aria-hidden="true">
                →
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
