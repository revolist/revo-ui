import { h } from 'preact';
import { useState } from 'preact/hooks';
import { ButtonControl as Button, Select } from '@revolist/ui/native-control';
import { componentHref } from '../routing';
import { Icon, type IconName } from './icons';
import { periods, definitions, kinds, type Kind } from './data';
export function Action({
  name,
  label,
  run,
  text = false,
  primary = false,
  pressed,
}: {
  name: IconName;
  label: string;
  run?: () => void;
  text?: boolean;
  primary?: boolean;
  pressed?: boolean;
}) {
  return (
    <Button
      unstyled
      class={
        'sales-action' +
        (text ? ' with-label' : '') +
        (primary ? ' is-primary' : '')
      }
      title={label}
      aria-pressed={pressed}
      aria-label={label}
      disabled={!run}
      onClick={run}
    >
      <Icon name={name} />
      {text && label}
    </Button>
  );
}

export function Picker({ add }: { add: (kind: Kind) => void }) {
  return (
    <div class="sales-picker">
      {kinds.map((kind) => (
        <Button unstyled key={kind} onClick={() => add(kind)}>
          <Icon
            name={
              ['cost', 'profit', 'budget', 'volume'].includes(kind)
                ? 'trend'
                : (kind as IconName)
            }
          />
          <span>
            {definitions[kind][0]}
            <small>
              {definitions[kind][1]} × {definitions[kind][2]} cells
            </small>
          </span>
          <Icon name="add" />
        </Button>
      ))}
    </div>
  );
}

function WorkspaceToggle({ standalone }: { standalone: boolean }) {
  const [dark, setDark] = useState(
    document.documentElement.dataset.theme === 'dark',
  );
  const toggleTheme = () => {
    const scheme = dark ? 'light' : 'dark';
    document.documentElement.dataset.rvColorScheme = scheme;
    document.documentElement.dataset.theme = scheme;
    try {
      localStorage.setItem('revo-ui-theme', scheme);
    } catch {
      // The active scheme still works when storage is disabled.
    }
    setDark(!dark);
  };
  return standalone ? (
    <Action
      name={dark ? 'sun' : 'moon'}
      label={dark ? 'Light theme' : 'Dark theme'}
      run={toggleTheme}
    />
  ) : (
    <a
      class="sales-action"
      href={componentHref('dashboard') + '?view=workspace'}
      title="Open full dashboard"
      aria-label="Open full dashboard"
    >
      <Icon name="focus" />
    </a>
  );
}

interface ToolbarProps {
  standalone: boolean;
  editing: boolean;
  period: string;
  setPeriod: (period: string) => void;
  setEditing: (editing: boolean) => void;
  undo?: () => void;
  redo?: () => void;
  library: boolean;
  openPicker: () => void;
}
export function Toolbar({
  standalone,
  editing,
  period,
  setPeriod,
  setEditing,
  undo,
  redo,
  library,
  openPicker,
}: ToolbarProps) {
  return (
    <div class="sales-toolbar">
      <div>
        {standalone ? (
          <h1 class="ts-title">Sales overview</h1>
        ) : (
          <h4 class="ts-title">Sales overview</h4>
        )}
        <p>Sample data · USD · Compared with 2024</p>
      </div>
      <div class="sales-actions">
        <WorkspaceToggle standalone={standalone} />
        <div class="sales-period">
          <Icon name="calendar" />
          <Select aria-label="Period" value={period} onValueChange={setPeriod}>
            {periods.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </div>
        {editing && (
          <>
            <Action name="undo" label="Undo" run={undo} />
            <Action name="redo" label="Redo" run={redo} />
          </>
        )}
        <Action
          name={editing ? 'done' : 'edit'}
          primary={editing}
          label={editing ? 'Done' : 'Edit layout'}
          text
          run={() => setEditing(!editing)}
        />
        {!library && (
          <Action
            name="add"
            label="Add widget"
            primary={!editing}
            text
            run={openPicker}
          />
        )}
      </div>
    </div>
  );
}
