import { DocumentationPage, documentationPage } from './documentation';
import {
  frameworkHref,
  currentRoute,
  siteHref,
  componentHref,
} from './routing';
import { useEffect, useState } from 'preact/hooks';
import { CdnGuide } from './cdn-guide';
import { Highlight } from './example-source';

const guides = [
  {
    name: 'React',
    relatedGuides: [
      'ssr-nextjs',
      'ssr-react-router',
      'ssr-tanstack-start',
      'integration-refine',
      'integration-lovable',
    ],
    entry: '@revolist/ui/react',
    language: 'TSX',
    description:
      'Use named components with normal React state and callbacks. React owns your children and custom content. Install React and react-dom in your application. Named React components automatically load their required styles; no separate CSS import is needed.',
    code: `import { useState } from 'react';
import { Button } from '@revolist/ui/react';

export default function Example() {
  const [count, setCount] = useState(0);
  return (
    <Button rounded variant="primary" onClick={() => setCount(count + 1)}>
      Create report · {count}
    </Button>
  );
}`,
  },
  {
    name: 'Vue',
    relatedGuides: ['ssr-nuxt', 'ssr-astro'],
    entry: '@revolist/ui/vue',
    language: 'Vue',
    description:
      'Import named Vue components in a single-file component. Use Vue events and slots; controls with a declared model also support v-model.',
    code: `<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@revolist/ui/vue';

const count = ref(0);
</script>

<template>
  <Button rounded variant="primary" @click="count++">
    Create report · {{ count }}
  </Button>
</template>`,
  },
  {
    name: 'Angular',
    relatedGuides: ['ssr-angular'],
    entry: '@revolist/ui/angular',
    language: 'TypeScript',
    description:
      'Import named standalone components and bind their typed inputs directly. SvgButton is the imported component; rv-svg-button is its template tag. Angular events and rvUiSlot templates keep content in Angular. Named adapters manage their own browser mount and hydration boundary. These named exports preview the next release; the Angular SSR guide includes the local public-package setup.',
    code: `import { Component, signal } from '@angular/core';
import { SvgButton } from '@revolist/ui/angular/svg-button';

@Component({
  selector: 'app-report-action',
  imports: [SvgButton],
  template: \`<rv-svg-button
    [label]="'Save ' + count()"
    [visibleLabel]="'Save ' + count()"
    (click)="count.set(count() + 1)"
  />\`,
})
export class ReportAction {
  readonly count = signal(0);
}`,
  },
  {
    name: 'Svelte',
    relatedGuides: ['ssr-sveltekit'],
    entry: '@revolist/ui/svelte',
    language: 'Svelte',
    description:
      'Import named Svelte 5 components with direct typed props and callbacks. Declared value models support bind:value (or the component’s model prop), and snippets provide custom content. These named exports preview the next release; the SvelteKit guide includes the local public-package setup.',
    code: `<script lang="ts">
import { SvgButton } from '@revolist/ui/svelte/svg-button';

let count = $state(0);
</script>

<SvgButton
  label={\`Save \${count}\`}
  visibleLabel={\`Save \${count}\`}
  onClick={() => count++}
/>`,
  },
  {
    name: 'Preact',
    relatedGuides: ['ssr', 'ssr-nestjs'],
    entry: '@revolist/ui/preact',
    language: 'TSX',
    description:
      'Use the components directly with Preact hooks. Configure your JSX runtime for Preact. Props, variants and callbacks are the same shared contracts used by the adapters.',
    code: `/** @jsxImportSource preact */
import '@revolist/ui/styles.css';
import { useState } from 'preact/hooks';
import { Button } from '@revolist/ui/preact';

export function Example() {
  const [count, setCount] = useState(0);
  return (
    <Button rounded variant="primary" onClick={() => setCount(count + 1)}>
      Create report · {count}
    </Button>
  );
}`,
  },
  {
    name: 'Vanilla TypeScript',
    relatedGuides: ['ssr-nestjs', 'javascript-cdn'],
    entry: '@revolist/ui/framework',
    language: 'TypeScript',
    description:
      'Mount a catalog component into a DOM element without an application framework. Render again to update props, then destroy the mount when its host is removed. Native controller entries are also available for framework-owned controls.',
    code: `import { createFrameworkMount, uiComponents } from '@revolist/ui/framework';

const host = document.querySelector<HTMLElement>('#report-action')!;
const mount = createFrameworkMount(host, () => {});
let count = 0;

function update() {
  mount.render(uiComponents.Button, {
    rounded: true,
    variant: 'primary',
    children: 'Create report · ' + count,
    onClick: () => { count++; update(); },
  });
}
update();

// Call when your view is disposed:
// mount.destroy();`,
  },
];

export function FrameworksPage() {
  const [active, setActive] = useState(currentRoute());
  useEffect(() => {
    const update = () => setActive(currentRoute());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const selected = guides.find(
    (guide) => guide.name.toLowerCase().replaceAll(' ', '-') === active,
  );
  if (active === 'javascript-cdn') return <CdnGuide />;
  if (documentationPage(active)) return <DocumentationPage id={active} />;
  return (
    <article class="framework-guide">
      <div class="component-intro">
        <span class="home-eyebrow">ONE LIBRARY. YOUR STACK.</span>
        <h1>{selected ? `${selected.name} integration` : 'Getting started'}</h1>
        <p>
          The same components, styling, and interaction patterns for financial
          apps, reporting, and project management—across React, Vue, Angular,
          Svelte, Preact, and vanilla TypeScript.
        </p>
      </div>
      {!selected && (
        <>
          <section
            class="framework-setup"
            aria-labelledby="framework-setup-title"
          >
            <h2 id="framework-setup-title">Install the package</h2>
            <p>Add Revo UI, then choose your framework below.</p>
            <pre>
              <code>pnpm add @revolist/ui</code>
            </pre>
            <p>
              React, Vue, Angular and Svelte adapters load their styles
              automatically. See{' '}
              <a href={frameworkHref('bundle-size')}>Bundle size</a> for
              extracted CSS and selective stylesheets. To customize and share a
              design, see{' '}
              <a href={frameworkHref('presets')}>Themes and presets</a>.
            </p>
          </section>
          <nav class="framework-jump-links" aria-label="Framework guides">
            {guides.map((guide) => (
              <a
                href={frameworkHref(
                  guide.name.toLowerCase().replaceAll(' ', '-'),
                )}
              >
                {guide.name}
              </a>
            ))}
            <a href={frameworkHref('ai-skills')}>AI Skills</a>
          </nav>
        </>
      )}
      {guides
        .filter((guide) => guide === selected)
        .map((guide) => (
          <section
            class="framework-card"
            id={guide.name.toLowerCase().replaceAll(' ', '-')}
            key={guide.name}
          >
            <div>
              <h2>{guide.name}</h2>
              <code>{guide.entry}</code>
            </div>
            <p>{guide.description}</p>
            <details open>
              <summary>Usage example · {guide.language}</summary>
              <pre>
                <Highlight code={guide.code} />
              </pre>
            </details>
            <nav
              class="framework-jump-links"
              aria-label={`${guide.name} related guides`}
            >
              {guide.relatedGuides.map((id) => (
                <a key={id} href={frameworkHref(id)}>
                  {documentationPage(id)?.label}
                </a>
              ))}
              <a href={frameworkHref('bundle-size')}>Styles and bundle size</a>
              <a href={frameworkHref('ai-skills')}>AI Skills</a>
              <a href={componentHref('buttons')}>Button examples</a>
            </nav>
          </section>
        ))}
    </article>
  );
}
