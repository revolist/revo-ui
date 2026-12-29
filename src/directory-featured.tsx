import { h } from 'preact';
import {
  Button,
  TextInput,
  ActivityMessage,
  ActivityTimeline,
  ActionBar,
  Checkbox,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Disclosure,
  ColorPicker,
  Combobox,
  Listbox,
  ListboxOption,
  Menu,
  MenuItem,
  MetricPanel,
  AreaChart,
  CalendarPicker,
} from '@revolist/ui/preact';
import mia from './assets/people/contact-1.jpg';
import alex from './assets/people/contact-2.jpg';

const symbols = {
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 4 4L19 6',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  copy: 'M9 9h11v12H9z M5 15H3V3h11v2',
  folder: 'M3 5h7l2 3h9v12H3z',
  trash: 'M3 6h18M6 9l1 12h10l1-12M9 6V3h6v3M10 10v7m4-7v7',
  close: 'M6 6l12 12M6 18 18 6',
  edit: 'm4 16 12-12 4 4-12 12-5 1zM14 6l4 4',
};
function icon(name: keyof typeof symbols) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={symbols[name]} />
    </svg>
  );
}
const frameworks = ['React', 'Remix', 'Relay'].map((label) => ({
  label,
  value: label,
}));
const revenue = [
  12, 19, 17, 28, 25, 36, 26, 32, 31, 42, 38, 43, 39, 50, 48, 54,
].map((value, index) => ({
  key: String(index),
  value,
  tooltip: { title: 'Revenue' },
}));
const commands = [
  ['edit', 'Rename', '↵'],
  ['copy', 'Duplicate', '⌘D'],
  ['folder', 'Move to…', ''],
  ['trash', 'Delete', '⌫'],
] as const;
const activity = [
  {
    id: 'approve',
    avatar: icon('check'),
    content: 'Approved',
    timestamp: 'Just now',
  },
  {
    id: 'edit',
    avatar: icon('edit'),
    content: 'Revised draft',
    timestamp: '12 min ago',
  },
  {
    id: 'create',
    avatar: icon('plus'),
    content: 'Created file',
    timestamp: '1 hr ago',
  },
];

// Compose inline surfaces so directory links never open a portal or take focus.
export const featuredPreviews = {
  button: () => (
    <div class="directory-row">
      <Button variant="primary">{icon('plus')} New project</Button>
      <Button>Cancel</Button>
    </div>
  ),
  'metric-panel': () => (
    <div class="directory-surface directory-revenue">
      <MetricPanel
        label="Revenue"
        items={[{ label: 'Revenue', value: '$42,850', detail: '+12.4%' }]}
      />
      <AreaChart
        ariaLabel="Revenue trend"
        data={revenue}
        height={44}
        showGrid={false}
        showPoints={false}
        tooltip={false}
      />
    </div>
  ),
  'color-picker': () => (
    <div class="directory-surface">
      <ColorPicker
        variant="picker"
        label="Brand color"
        inline
        defaultValue="#2563eb"
        sliders={['hue']}
        eyeDropper={false}
        alpha={false}
        inputs={['hex']}
      />
    </div>
  ),
  combobox: () => (
    <div class="directory-stack">
      <Combobox
        source={frameworks}
        value={undefined}
        placeholder="Re"
        config={{ ariaLabel: 'Framework' }}
        onChange={() => {}}
      />
      <Listbox onSelect={() => {}} label="Matching frameworks">
        {frameworks.map(({ label }) => (
          <ListboxOption
            key={label}
            value={label}
            label={label}
            selected={label === 'React'}
          />
        ))}
      </Listbox>
    </div>
  ),
  'date-picker': () => (
    <div class="directory-surface">
      <CalendarPicker
        onSelectionChange={() => {}}
        defaultMonth="2026-02-01"
        referenceDate="2026-02-02"
        selected="2026-02-11"
        cellSize={21}
        weekStartsOn={0}
        fixedWeeks={false}
        showTodayButton={false}
      />
    </div>
  ),
  dialog: () => (
    <div class="directory-surface directory-confirm">
      <DialogHeader>Delete file?{icon('close')}</DialogHeader>
      <DialogBody>Remove Draft.pdf from this project?</DialogBody>
      <DialogFooter>
        <Button size="compact">Cancel</Button>
        <Button size="compact" className="directory-delete">
          Delete
        </Button>
      </DialogFooter>
    </div>
  ),
  menu: () => (
    <Menu label="File actions">
      {commands.map(([id, name, key]) => (
        <MenuItem key={id} className={'directory-command-' + id}>
          {icon(id)}
          {name}
          <small>{key}</small>
        </MenuItem>
      ))}
    </Menu>
  ),
  'text-input': () => (
    <div class="directory-stack">
      <b>Work email</b>
      <div class="directory-email">
        {icon('mail')}
        <TextInput
          aria-label="Work email"
          value="alex@studio.co"
          onValueChange={() => {}}
        />
        {icon('check')}
      </div>
      <span class="directory-success">Email verified</span>
    </div>
  ),
  accordion: () => (
    <div class="directory-surface">
      {['Overview', 'Shipping', 'Returns'].map((label) => {
        const open = label === 'Shipping';
        return (
          <Disclosure
            key={label}
            open={open}
            summary={
              <>
                {label}
                {icon(open ? 'up' : 'down')}
              </>
            }
          >
            {open && 'Delivered in 2–4 days.'}
          </Disclosure>
        );
      })}
    </div>
  ),
  'action-bar': () => (
    <div class="directory-stack">
      <Checkbox checked label="Proposal.pdf" />
      <Checkbox checked label="Budget.xlsx" />
      <ActionBar
        label="File actions"
        count={2}
        selectionLabel="2 selected"
        positioning={{ mode: 'inline' }}
        actions={[{ id: 'archive', label: 'Archive' }]}
        onAction={() => {}}
      />
    </div>
  ),
  'activity-messages': () => (
    <div class="directory-stack">
      <ActivityMessage
        avatar={<img src={mia} alt="" />}
        header="Mia"
        timestamp="9:41"
      >
        Ready for review?
      </ActivityMessage>
      <ActivityMessage
        avatar={<img src={alex} alt="" />}
        header="Alex"
        timestamp="9:42"
      >
        Looks great to me!
      </ActivityMessage>
    </div>
  ),
  'activity-timeline': () => (
    <ActivityTimeline
      layout="compact"
      label="File history"
      entries={activity}
    />
  ),
};
