import { h, type VNode } from 'preact';
import { useState } from 'preact/hooks';
import { Button, SegmentedSwitch } from '@revolist/ui/preact';
import { Highlight } from './example-source';
import {
  buttonSourceNode,
  defaultSettings,
  PlaygroundButton,
  PlaygroundIcon,
  previewSource,
  WorkspacePreview,
  type ButtonSettings,
  type SourceFramework,
} from './playground-samples';
import type { PlaygroundPage } from './component-catalog-pages';
import { demos } from './playground/registry';
import { PlaygroundProperties } from './playground/properties';
import { sampleSource } from './playground/source';
import { vueSource } from './playground/vue-source';
import { angularSource } from './playground/angular-source';
import { toasterSource } from './playground/toaster-source';
import type { Demo, Settings } from './playground/model';
import './component-playground.css';

const previewModes = (title: string) => [
  { label: 'Workspace', value: 'workspace' as const },
  { label: title, value: 'component' as const },
];
const sourceFrameworks: { label: string; value: SourceFramework }[] = [
  { label: 'React', value: 'react' },
  { label: 'Preact', value: 'preact' },
  { label: 'Vue', value: 'vue' },
  { label: 'Angular', value: 'angular' },
];

function sourceLanguage(
  format: SourceFormat | undefined,
  framework: SourceFramework,
) {
  if (format === 'Native' || framework === 'angular') {
    return 'TS';
  }
  if (framework === 'vue') {
    return 'SFC';
  }
  return 'TSX';
}

function LiveSource({
  generate,
  format,
}: {
  generate: (framework: SourceFramework) => string;
  format?: SourceFormat;
}) {
  const [framework, setFramework] = useState<SourceFramework>('react');
  const [copy, setCopy] = useState<{ code: string; label: string }>();
  const code = generate(format === 'Preact' ? 'preact' : framework);
  const copied = copy?.code === code ? copy.label : '';
  return (
    <div class="playground-source">
      <div
        class="playground-row playground-source-toolbar"
        data-framework-selector={!format || undefined}
      >
        <div class="playground-row playground-source-format">
          <PlaygroundIcon name="code" />
          {format ? (
            <span>{format}</span>
          ) : (
            <SegmentedSwitch
              role="radiogroup"
              ariaLabel="Source framework"
              value={framework}
              options={sourceFrameworks}
              onChange={(value) => {
                setFramework(value);
                setCopy(undefined);
              }}
            />
          )}
          <span>{sourceLanguage(format, framework)}</span>
        </div>
        <Button
          variant="ghost"
          size="compact"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopy({ code, label: 'Copied' });
            } catch {
              setCopy({ code, label: 'Select text to copy' });
            }
          }}
        >
          <PlaygroundIcon name={copied === 'Copied' ? 'check' : 'copy'} />
          {copied || 'Copy'}
        </Button>
      </div>
      <pre role="region" aria-label="Live source" tabIndex={0}>
        <Highlight code={code} />
      </pre>
    </div>
  );
}

function ButtonPreview({
  settings,
  workspace,
  report,
}: {
  settings: ButtonSettings;
  workspace: boolean;
  report: (message: string) => void;
}) {
  if (workspace) {
    return <WorkspacePreview settings={settings} report={report} />;
  }
  return (
    <PlaygroundButton
      settings={settings}
      onClick={() =>
        report(`${settings.label || defaultSettings.label} clicked`)
      }
    />
  );
}

type PreviewMode = 'workspace' | 'component';

function PreviewToolbar({
  title,
  mode,
  setMode,
  expanded,
  toggleExpanded,
}: {
  title: string;
  mode: PreviewMode;
  setMode: (mode: PreviewMode) => void;
  expanded: boolean;
  toggleExpanded: () => void;
}) {
  const toggleLabel = expanded ? 'Show properties' : 'Expand preview';
  return (
    <div class="playground-row playground-toolbar">
      <span class="playground-row playground-status">
        <span aria-hidden="true" />
        Live preview
      </span>
      {
        <SegmentedSwitch
          role="radiogroup"
          ariaLabel="Preview"
          value={mode}
          options={previewModes(title)}
          onChange={setMode}
        />
      }
      <Button
        size="compact"
        variant="ghost"
        aria-label={toggleLabel}
        title={toggleLabel}
        onClick={toggleExpanded}
      >
        <PlaygroundIcon name={expanded ? 'sliders' : 'expand'} />
      </Button>
    </div>
  );
}

type SourceFormat = 'Native' | 'Preact';

function sourceFormat(name: string): SourceFormat | undefined {
  const native = ['BenchmarkCard', 'MetricProgressRow', 'RecordNavigation'];
  if (native.includes(name)) {
    return 'Native';
  }
  if (['Select', 'AppearanceConfigurator'].includes(name)) {
    return 'Preact';
  }
}

function demoSource({
  name,
  demo,
  sample,
  settings,
  framework,
}: {
  name: string;
  demo?: Demo;
  sample?: VNode;
  settings: Settings;
  framework: SourceFramework;
}) {
  if (framework === 'vue' || framework === 'angular') {
    if (name === 'Toaster') {
      return toasterSource(settings, framework);
    }
    const node = sample ?? buttonSourceNode(settings as ButtonSettings);
    const componentName = sample ? (demo?.name ?? name) : 'Button';
    return framework === 'vue'
      ? vueSource(node, componentName)
      : angularSource(node, componentName);
  }
  return jsxSource(name, demo, sample, settings, framework);
}

function jsxSource(
  name: string,
  demo: Demo | undefined,
  sample: VNode | undefined,
  settings: Settings,
  framework: 'react' | 'preact',
) {
  if (demo?.source) {
    const source = demo.source(settings);
    if (name === 'Toaster' && framework === 'react') {
      return source.replace("'@revolist/ui/preact'", "'@revolist/ui/react'");
    }
    return source;
  }
  if (sample) {
    return sampleSource(sample, demo?.name ?? name, framework);
  }
  return previewSource(settings as ButtonSettings, framework);
}

function DemoPreview({
  demo,
  sample,
  mode,
  settings,
  update,
}: {
  demo: Demo;
  sample: VNode;
  mode: PreviewMode;
  settings: Settings;
  update: (patch: Settings) => void;
}) {
  const workspace = mode === 'workspace';
  const className = workspace
    ? 'playground-workspace playground-context'
    : 'playground-isolated';
  return (
    <div class={className}>
      {workspace && (
        <header>
          <strong>{demo.title}</strong>
          <small>{demo.detail}</small>
        </header>
      )}
      <div class="playground-example">
        {demo.trigger?.(settings, update)}
        {sample}
      </div>
      {workspace && demo.workspace?.(settings)}
    </div>
  );
}

function usePlayground(page: PlaygroundPage) {
  const demo = demos[page.id];
  const initial = () =>
    demo
      ? Object.fromEntries(
          demo.fields.map(({ key, initial }) => [key, initial]),
        )
      : defaultSettings;
  const [settings, setSettings] = useState<Settings>(initial);
  const [mode, setMode] = useState<PreviewMode>('workspace');
  const [expanded, setExpanded] = useState(false);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [message, report] = useState('');
  const update = (patch: Settings) =>
    setSettings((current) => ({ ...current, ...patch }));
  const selectMode = (mode: PreviewMode) => {
    setMode(mode);
    report('');
  };
  const reset = () => {
    setSettings(initial());
    setPreviewVersion((version) => version + 1);
    report('');
  };
  return {
    demo,
    settings,
    update,
    mode,
    selectMode,
    expanded,
    previewVersion,
    toggleExpanded: () => setExpanded((value) => !value),
    message,
    report,
    reset,
  };
}

export function ComponentPlayground({
  page,
  label = 'Component playground',
}: {
  page: PlaygroundPage;
  label?: string;
}) {
  const state = usePlayground(page);
  const { demo, settings, update, mode, expanded, previewVersion } = state;
  const sample = demo?.render(settings, update);
  const buttonSettings = settings as ButtonSettings;
  const generate = (framework: SourceFramework) =>
    demoSource({ name: page.name, demo, sample, settings, framework });
  return (
    <section
      class="component-playground"
      aria-label={label}
      data-expanded={expanded || undefined}
    >
      <PreviewToolbar
        title={page.title.length > 16 ? 'Component' : page.title}
        mode={mode}
        setMode={state.selectMode}
        expanded={expanded}
        toggleExpanded={state.toggleExpanded}
      />
      <div class="playground-stage" data-rv-color-scheme="light">
        {sample && demo ? (
          <DemoPreview
            key={previewVersion}
            demo={demo}
            sample={sample}
            mode={mode}
            settings={settings}
            update={update}
          />
        ) : (
          <ButtonPreview
            key={previewVersion}
            settings={buttonSettings}
            workspace={mode === 'workspace'}
            report={state.report}
          />
        )}
        <output class="playground-announcement" aria-live="polite">
          {state.message}
        </output>
      </div>
      <LiveSource generate={generate} format={sourceFormat(page.name)} />
      {!expanded && (
        <PlaygroundProperties
          demo={demo}
          settings={buttonSettings}
          update={update}
          reset={state.reset}
        />
      )}
    </section>
  );
}
