import { h } from 'preact';
import { HistoryControls, SvgButton, Tooltip } from '@revolist/ui/preact';
import { ButtonControl as Button } from '@revolist/ui/native-control';
import { Icon, type IconName } from './icons';
import { definitions, kinds, type Kind } from './data';
export function Action({
  name,
  label,
  run,
  text = false,
  pressed,
}: {
  name: IconName;
  label: string;
  run?: () => void;
  text?: boolean;
  pressed?: boolean;
}) {
  return (
    <Tooltip text={label} delay={350} disabled={!run}>
      <Button
        unstyled
        class={'sales-action' + (text ? ' with-label' : '')}
        aria-pressed={pressed}
        aria-label={label}
        disabled={!run}
        onClick={run}
      >
        <Icon name={name} />
        {text && label}
      </Button>
    </Tooltip>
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
  undo: () => void;
  redo: () => void;
  undoCount: number;
  redoCount: number;
  library: boolean;
  togglePicker: () => void;
}
export function Toolbar({
  undo,
  redo,
  undoCount,
  redoCount,
  library,
  togglePicker,
}: ToolbarProps) {
  return (
    <div class="sales-actions">
      <Tooltip
        filter="button"
        delay={350}
        renderContent={({ target }) => target.getAttribute('aria-label') ?? ''}
      >
        <HistoryControls
          label="Layout history"
          onUndo={undo}
          onRedo={redo}
          canUndo={undoCount > 0}
          canRedo={redoCount > 0}
          undoCount={undoCount || undefined}
          redoCount={redoCount || undefined}
        />
      </Tooltip>
      <Tooltip text="Add widget" delay={350}>
        <SvgButton
          label="Add widget"
          variant="solid"
          iconContent={<Icon name="add" />}
          aria-pressed={library}
          onClick={togglePicker}
        />
      </Tooltip>
    </div>
  );
}
