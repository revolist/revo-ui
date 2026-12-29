import {
  Button,
  ButtonGroup,
  Checkbox,
  ChoiceChips,
  IconButton,
  Listbox,
  ListboxOption,
  OptionButton,
  RadioGroup,
  SegmentedSwitch,
  Switch,
  Tabs,
  ToggleButton,
} from '@revolist/ui/preact';
import { type Demo, choice, text, toggle } from './model';

const sides = ['Left', 'Center', 'Right'];
const options = (values: string[]) =>
  values.map((value) => ({ value, label: value }));
const views = options(['Day', 'Week', 'Month']);
const schedule: Record<string, string> = {
  Day: 'Today · Design review at 10:00',
  Week: 'This week · 3 reviews and 1 release',
  Month: 'This month · 4 releases and 12 reviews',
};
const access = options(['Viewer', 'Editor', 'Owner']);
const priorities = options(['Low', 'Normal', 'High']);
const stages = options(['Overview', 'Activity', 'Members']);
const projects = options(['Atlas', 'Northstar', 'Horizon']);

export const selectionFields = {
  'button-group': {
    title: 'Text alignment',
    detail: 'Position the heading within the report',
    fields: [
      text('label', 'Group label', 'Alignment'),
      choice('side', 'Alignment', sides, 'Left'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <ButtonGroup label={p.label}>
        {sides.map((side) => (
          <Button
            key={side}
            disabled={p.disabled}
            aria-pressed={p.side === side}
            onClick={() => set({ side })}
          >
            {side}
          </Button>
        ))}
      </ButtonGroup>
    ),
    workspace: (p) => (
      <div style={{ width: '100%', textAlign: p.side.toLowerCase() }}>
        <strong>Quarterly report</strong>
      </div>
    ),
  },
  'icon-button': {
    title: 'Project members',
    detail: 'Add a teammate to the workspace',
    fields: [
      text('label', 'Accessible label', 'Add member'),
      choice('variant', 'Variant', ['primary', 'solid', 'ghost'], 'primary'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <IconButton
        label={p.label}
        variant={p.variant}
        disabled={p.disabled}
        onClick={() => set({ members: (p.members ?? 3) + 1 })}
      >
        +
      </IconButton>
    ),
    workspace: (p) => (
      <small aria-live="polite">{p.members ?? 3} members</small>
    ),
  },
  'toggle-button': {
    title: 'Save a report',
    detail: 'Keep this report in your bookmarks',
    fields: [
      text('label', 'Label', 'Bookmark'),
      toggle('pressed', 'Pressed', false),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <ToggleButton
        pressed={p.pressed}
        disabled={p.disabled}
        onPressedChange={(pressed) => set({ pressed })}
      >
        {p.label}
      </ToggleButton>
    ),
    workspace: (p) => (
      <small aria-live="polite">
        {p.pressed ? 'Report saved to bookmarks' : 'Report is not bookmarked'}
      </small>
    ),
  },
  checkbox: {
    title: 'Email preferences',
    detail: 'Choose whether to receive project updates',
    fields: [
      text('label', 'Label', 'Email updates'),
      toggle('checked', 'Checked', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <Checkbox
        label={p.label}
        checked={p.checked}
        disabled={p.disabled}
        onChange={(checked) => set({ checked })}
      />
    ),
  },
  switch: {
    title: 'Workspace notifications',
    detail: 'Turn workspace alerts on or off',
    fields: [
      text('label', 'Label', 'Notifications'),
      toggle('checked', 'Checked', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <Switch
        label={p.label}
        checked={p.checked}
        disabled={p.disabled}
        onChange={(checked) => set({ checked })}
      />
    ),
  },
  'radio-group': {
    title: 'Report access',
    detail: 'Choose the default role for invited teammates',
    fields: [
      text('label', 'Label', 'Default role'),
      choice('value', 'Role', ['Viewer', 'Editor', 'Owner'], 'Viewer'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <RadioGroup
        label={p.label}
        options={access}
        disabled={p.disabled}
        value={p.value}
        onChange={(value) => set({ value })}
      />
    ),
  },
  'choice-chips': {
    title: 'Issue priority',
    detail: 'Set the priority for this issue',
    fields: [
      text('label', 'Accessible label', 'Priority'),
      choice('value', 'Priority', ['Low', 'Normal', 'High'], 'Normal'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <ChoiceChips
        ariaLabel={p.label}
        options={priorities}
        value={p.value}
        disabled={p.disabled}
        onChange={(value) => set({ value })}
      />
    ),
  },
  'option-button': {
    title: 'Delivery methods',
    detail: 'Include a backup copy of the report by email',
    fields: [
      text('label', 'Label', 'Email copy'),
      text('detail', 'Detail', 'Weekly digest'),
      toggle('selected', 'Selected', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <OptionButton
        label={p.label}
        detail={p.detail}
        selected={p.selected}
        disabled={p.disabled}
        onClick={() => set({ selected: !p.selected })}
      />
    ),
  },
  'segmented-switch': {
    title: 'Calendar view',
    detail: 'Choose the time span shown in the calendar',
    fields: [
      toggle('disabled', 'Disabled', false),
      choice('value', 'Selected view', ['Day', 'Week', 'Month'], 'Week'),
    ],
    render: (p, set) => (
      <SegmentedSwitch
        disabled={p.disabled}
        ariaLabel="View"
        role="radiogroup"
        options={views}
        value={p.value}
        onChange={(value) => set({ value })}
      />
    ),
    workspace: (p) => <small aria-live="polite">{schedule[p.value]}</small>,
  },
  tabs: {
    title: 'Project sections',
    detail: 'Switch between sections of the project',
    fields: [
      text('label', 'Accessible label', 'Project sections'),
      choice(
        'value',
        'Selected tab',
        ['Overview', 'Activity', 'Members'],
        'Overview',
      ),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <Tabs
        ariaLabel={p.label}
        options={stages}
        value={p.value}
        disabled={p.disabled}
        onChange={(value) => set({ value })}
      />
    ),
    workspace: (p) => (
      <small aria-live="polite">
        {
          (
            {
              Overview: 'Atlas is on track for Friday.',
              Activity: 'Sam updated the delivery date.',
              Members: 'Alex Kim and Sam Lee have access.',
            } as Record<string, string>
          )[p.value]
        }
      </small>
    ),
  },
  listbox: {
    title: 'Recent projects',
    detail: 'Choose a project from a compact list',
    fields: [
      text('label', 'Accessible label', 'Recent projects'),
      choice(
        'value',
        'Selected project',
        ['Atlas', 'Northstar', 'Horizon'],
        'Atlas',
      ),
      toggle('archive', 'Disable Horizon', false),
    ],
    render: (p, set) => (
      <Listbox label={p.label} onSelect={(value) => set({ value })}>
        {projects.map(({ value, label }) => (
          <ListboxOption
            key={value}
            value={value}
            label={label}
            selected={p.value === value}
            disabled={p.archive && value === 'Horizon'}
          />
        ))}
      </Listbox>
    ),
  },
} satisfies Record<string, Demo>;
