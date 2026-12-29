import { h } from 'preact';
import { ButtonControl as Button } from '@revolist/ui/native-control';
import { componentHref } from '../routing';
import { Icon, type IconName } from './icons';
import { definitions, kinds, type Kind } from './data';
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

interface ToolbarProps {
  standalone: boolean;
  undo?: () => void;
  redo?: () => void;
  library: boolean;
  togglePicker: () => void;
}
export function Toolbar({
  standalone,
  undo,
  redo,
  library,
  togglePicker,
}: ToolbarProps) {
  return (
    <div class="sales-actions">
      <Action name="undo" label="Undo" run={undo} />
      <Action name="redo" label="Redo" run={redo} />
      {!standalone && (
        <a
          class="sales-action"
          href={componentHref('dashboard') + '?view=workspace'}
          title="Open full dashboard"
          aria-label="Open full dashboard"
        >
          <Icon name="focus" />
        </a>
      )}
      <Action
        name="add"
        label="Add widget"
        primary
        text
        pressed={library}
        run={togglePicker}
      />
    </div>
  );
}
