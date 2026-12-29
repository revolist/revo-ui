import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button } from '@revolist/ui/preact';
import portrait1 from './assets/people/contact-1.jpg';
import portrait2 from './assets/people/contact-2.jpg';
import portrait3 from './assets/people/contact-3.jpg';

export type ButtonSettings = {
  label: string;
  variant: 'primary' | 'solid' | 'default';
  size: 'compact' | 'default' | 'large';
  icon: boolean;
  rounded: boolean;
  disabled: boolean;
  busy: boolean;
};

export const defaultSettings: ButtonSettings = {
  label: 'Add member',
  variant: 'primary',
  size: 'default',
  icon: true,
  rounded: false,
  disabled: false,
  busy: false,
};

const buttonLabel = (label: string) => label || defaultSettings.label;

function buttonMarkup(settings: ButtonSettings) {
  const { variant, size, rounded, busy, disabled, icon, label } = settings;
  const props = [
    variant !== 'default' && `variant="${variant}"`,
    size !== 'default' && `size="${size}"`,
    rounded && 'rounded',
    disabled && 'disabled',
    busy && 'busy',
  ].filter(Boolean);
  const title = buttonLabel(label);
  const text = /[<>{}&]|^\s|\s$|\s{2}/.test(title)
    ? `{${JSON.stringify(title)}}`
    : title;
  const children = icon ? `<span aria-hidden="true">+</span> ${text}` : text;
  const tag = ['Button', ...props].join(' ');
  return `<${tag}>\n  ${children}\n</Button>`;
}

export type SourceFramework = 'react' | 'preact' | 'vue' | 'angular';

export function buttonSourceNode(settings: ButtonSettings) {
  const { variant, size, rounded, busy, disabled, icon, label } = settings;
  return (
    <Button
      variant={variant !== 'default' ? variant : undefined}
      size={size !== 'default' ? size : undefined}
      rounded={rounded || undefined}
      busy={busy || undefined}
      disabled={disabled || undefined}
    >
      {icon && <span aria-hidden="true">+</span>}
      {icon && ' '}
      {buttonLabel(label)}
    </Button>
  );
}

export function previewSource(
  settings: ButtonSettings,
  framework: 'react' | 'preact',
) {
  return `import { Button } from '@revolist/ui/${framework}';\n\n${buttonMarkup(settings)}`;
}

export function PlaygroundButton({
  settings,
  undo = false,
  onClick,
}: {
  settings: ButtonSettings;
  undo?: boolean;
  onClick: () => void;
}) {
  const { variant, size, rounded, busy, disabled, label, icon } = settings;
  return (
    <Button {...{ variant, size, rounded, busy, disabled }} onClick={onClick}>
      {icon && <span aria-hidden="true">{undo ? '✓' : '+'}</span>}
      {undo ? 'Undo' : buttonLabel(label)}
    </Button>
  );
}

export function WorkspacePreview({
  settings,
  report,
}: {
  settings: ButtonSettings;
  report: (message: string) => void;
}) {
  const [added, setAdded] = useState(false);
  return (
    <div class="playground-workspace">
      <div class="playground-row">
        <span class="playground-workspace-icon">
          <PlaygroundIcon name="workspace" />
        </span>
        <div>
          <strong>Design workspace</strong>
          <small>{added ? 4 : 3} members</small>
        </div>
      </div>
      <div class="playground-workspace-actions playground-row">
        <div class="playground-faces" aria-hidden="true">
          {[portrait1, portrait2, portrait3].map((src) => (
            <img key={src} src={src} alt="" width="32" height="32" />
          ))}
          {added && <span>JL</span>}
        </div>
        <PlaygroundButton
          settings={settings}
          undo={added}
          onClick={() => {
            setAdded(!added);
            report(added ? 'Member removed' : 'Member added');
          }}
        />
      </div>
    </div>
  );
}

const icons = {
  workspace: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  reset: 'M3 12a9 9 0 1 1 3 6M3 6v6h6',
  expand: 'M9 3H3v6m12-6h6v6m0 6v6h-6M3 15v6h6',
  sliders: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-5 0v6',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18',
  copy: 'M8 8h12v13H8zM16 5V3H4v13h1',
  check: 'm4 12 5 5L20 6',
};

export function PlaygroundIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
