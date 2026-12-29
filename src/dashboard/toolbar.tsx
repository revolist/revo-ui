import { h, type ComponentChildren } from 'preact';
import {
  Button as StyledButton,
  HistoryControls,
  SvgButton,
  Switch,
  Toolbar,
  ToolbarGroup,
  Tooltip,
} from '@revolist/ui/preact';
import { ButtonControl as Button } from '@revolist/ui/native-control';
import { Icon, type IconName } from './icons';
import { arrangeDashboard } from '@revolist/ui/native';
import { GapFillControl } from './gap-fill-control';
import type { useBoard } from './workspace';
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

interface ToolbarProps {
  undo: () => void;
  redo: () => void;
  undoCount: number;
  redoCount: number;
  library: boolean;
  togglePicker: () => void;
}
function HistoryAndAdd({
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

function LayoutControls({
  board,
  layouts,
}: {
  board: ReturnType<typeof useBoard>;
  layouts?: ComponentChildren;
}) {
  const { floating, setFloating, widgets, change } = board;
  const fixed = widgets.length > 0 && widgets.every((w) => w.noResize);
  function fixSizes() {
    change(
      widgets.map((w) => ({ ...w, noResize: !fixed })),
      fixed ? 'Resizing enabled' : 'All widget sizes fixed',
    );
  }
  const compact = () => change(arrangeDashboard(widgets), 'Widgets arranged');
  return (
    <ToolbarGroup className="sales-layout-actions" label="Layout settings">
      <Switch
        label="Auto-pack"
        labelPosition="after"
        checked={!floating}
        onChange={(checked) => {
          if (checked) {
            compact();
          }
          setFloating(!checked);
        }}
      />
      <Tooltip text="Keep current widget sizes while moving" delay={350}>
        <StyledButton
          variant="ghost"
          size="compact"
          aria-pressed={fixed}
          onClick={fixSizes}
          disabled={!widgets.length}
        >
          <Icon name={fixed ? 'fixed' : 'size'} />
          Fix sizes
        </StyledButton>
      </Tooltip>
      <Tooltip text="Arrange widgets into open spaces" delay={350}>
        <StyledButton variant="ghost" size="compact" onClick={compact}>
          <Icon name="compact" />
          Compact
        </StyledButton>
      </Tooltip>
      <GapFillControl
        scope="grid"
        value={board.gapFill}
        onChange={(mode) => board.setGapFill(mode ?? 'off')}
      />
      {layouts}
      <StyledButton variant="ghost" size="compact" onClick={board.reset}>
        <Icon name="reset" />
        Reset layout
      </StyledButton>
    </ToolbarGroup>
  );
}

export function WidgetGridToolbar({
  board,
  actions,
  layouts,
}: {
  board: ReturnType<typeof useBoard>;
  actions: ToolbarProps;
  layouts?: ComponentChildren;
}) {
  return (
    <Toolbar className="sales-toolbar" label="Widget grid controls">
      <LayoutControls board={board} layouts={layouts} />
      <HistoryAndAdd {...actions} />
    </Toolbar>
  );
}
