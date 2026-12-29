import { h } from 'preact';
import {
  AiPromptInput,
  AssigneePicker,
  DateTimeField,
  Alert,
  Attachments,
  Avatar,
  Badge,
  BarChart,
  Button,
  Cascader,
  Checkbox,
  ColorPalette,
  DateInput,
  DurationField,
  FieldGroup,
  FormField,
  Legend,
  Listbox,
  ListboxOption,
  Menu,
  MenuItem,
  MiniCalendar,
  Pane,
  ProgressBar,
  Rating,
  SearchInput,
  SegmentedSwitch,
  SingleValueSlider,
  SliderField,
  SplitLayout,
  Switch,
  TextInput,
  Toolbar,
  Tooltip,
  Tree,
} from '@revolist/ui/preact';
import { workspacePreviews, trend } from './directory-workspaces';
import { Sample } from './theme-samples';

const skip = () => {};

const people = ['Alex Kim', 'Mia Lee', 'Sam Hill'];
const location = [
  {
    id: 'eu',
    label: 'Europe',
    children: [
      { id: 'pt', label: 'Portugal' },
      { id: 'es', label: 'Spain' },
    ],
  },
];

export const familyPreviews = {
  ...workspacePreviews,
  'ai-assistant': () => (
    <AiPromptInput
      value="Summarize sales"
      onValueChange={skip}
      onSubmit={skip}
    />
  ),
  'selection-controls': () => (
    <div class="directory-stack">
      <Checkbox label="Email" checked />
      <Checkbox label="SMS" />
      <Switch label="Notify me" checked onChange={skip} />
    </div>
  ),
  'tabs-and-lists': () => (
    <div class="directory-stack">
      <SegmentedSwitch
        ariaLabel="Tasks"
        value="Open"
        options={['Open', 'Done'].map((label) => ({ label, value: label }))}
        onChange={skip}
      />
      <Checkbox label="Review proposal" />
      <Checkbox label="Send invoice" />
    </div>
  ),
  'inputs-and-forms': () => (
    <div class="directory-stack">
      <FormField label="Name">
        <TextInput value="Mia Lee" />
      </FormField>
      <FormField label="Role">
        <TextInput value="Designer" />
      </FormField>
    </div>
  ),
  'multi-selects-autocomplete': () => (
    <div class="directory-stack">
      <SearchInput value="a" onValueChange={skip} />
      <Listbox label="People" onSelect={skip}>
        {people.map((label) => (
          <ListboxOption
            key={label}
            value={label}
            label={label}
            selected={label !== 'Sam Hill'}
          />
        ))}
      </Listbox>
    </div>
  ),
  sliders: () => (
    <div class="directory-stack">
      <SliderField
        ariaLabel="Volume"
        label="Volume"
        layout="stacked"
        value={68}
        min={0}
        max={100}
        onChange={skip}
      />
      <SingleValueSlider
        ariaLabel="Balance"
        value={35}
        min={0}
        max={100}
        onChange={skip}
      />
    </div>
  ),
  'calendar-and-dates': () => (
    <div class="directory-stack">
      <b>Delivery date</b>
      <MiniCalendar
        label="Delivery"
        value="2026-02-11"
        referenceDate="2026-02-11"
        days={5}
        onValueChange={skip}
      />
    </div>
  ),
  'time-pickers': () => (
    <div class="directory-stack">
      <b>Office hours</b>
      <div class="directory-stack">
        <DateTimeField kind="time" value="09:00" onValueChange={skip} />
        <DateTimeField kind="time" value="17:30" onValueChange={skip} />
      </div>
    </div>
  ),
  'date-and-time-fields': () => (
    <div class="directory-stack">
      <b>Appointment</b>
      <DateInput value="2026-02-11" label="Date" onValueChange={skip} />
      <Badge>10:30 AM</Badge>
    </div>
  ),
  'duration-and-effort': () => (
    <div class="directory-stack">
      <b>Estimated effort</b>
      <DurationField
        value="2h"
        defaultUnit="hour"
        label="Duration"
        onChange={skip}
      />
    </div>
  ),
  'resource-selection': () => (
    <div class="directory-stack">
      <b>Team members</b>
      <div class="directory-row">
        {people.map((value) => (
          <Avatar key={value} value={value} size={34} />
        ))}
      </div>
    </div>
  ),
  'assignee-field': () => (
    <AssigneePicker
      id="directory-assignees"
      options={people.slice(0, 2).map((label) => ({ label, value: label }))}
      value={[{ value: 'Alex Kim', units: 100 }]}
      defaultUnits={100}
      change={skip}
      apply={skip}
      cancel={skip}
    />
  ),
  legend: () => (
    <Legend
      label="Order status"
      items={['Paid', 'Pending', 'Refunded'].map((label, i) => ({
        label,
        id: label,
        color: ['#2563eb', '#f59e0b', '#10b981'][i],
      }))}
    />
  ),

  color: () => (
    <div class="directory-stack">
      <b>Accent color</b>
      <ColorPalette
        value="#2563eb"
        ariaLabel="Colors"
        defaultLabel="Default"
        colorAriaLabel={(o) => o.label}
        onChange={skip}
      />
    </div>
  ),
  'field-configurators': () => (
    <FieldGroup heading="Visible columns">
      <div class="directory-stack">
        <Checkbox label="Order ID" checked />
        <Checkbox label="Amount" checked />
        <Checkbox label="Notes" />
      </div>
    </FieldGroup>
  ),
  'formatting-controls': () => (
    <div class="directory-stack">
      <Sample name="TypographyControls" />
      <b>Quarterly report</b>
    </div>
  ),
  'charts-and-range-selection': () => (
    <div class="directory-stack">
      <BarChart data={trend} ariaLabel="Sales" height={76} />
      <SingleValueSlider
        ariaLabel="Period"
        value={70}
        min={0}
        max={100}
        onChange={skip}
      />
    </div>
  ),
  'dialogs-and-floating-surfaces': () => (
    <div class="directory-surface directory-stack">
      <b>Share report</b>
      <TextInput value="alex@studio.co" />
      <Button variant="primary">Send invite</Button>
    </div>
  ),
  tooltip: () => (
    <div class="directory-stack">
      <Badge variant="solid">Copy to clipboard</Badge>
      <Tooltip text="Copy to clipboard">
        <Button>Copy</Button>
      </Tooltip>
    </div>
  ),
  'menus-and-toolbars': () => (
    <Toolbar label="Edit">
      <Button>Cut</Button>
      <Button>Copy</Button>
      <Button>Paste</Button>
    </Toolbar>
  ),
  'status-and-feedback': () => (
    <div class="directory-stack">
      <Alert tone="success" title="Upload complete" />
      <ProgressBar ariaLabel="Upload" value={100} />
    </div>
  ),
  layout: () => (
    <SplitLayout>
      <Pane>
        <div class="directory-pane">Sidebar</div>
      </Pane>
      <Pane>
        <div class="directory-pane">Content</div>
      </Pane>
    </SplitLayout>
  ),
  'progress-and-rating': () => (
    <div class="directory-stack">
      <Rating value={4} label="Rating" onChange={skip} />
      <ProgressBar value={80} ariaLabel="Score" />
    </div>
  ),
  attachments: () => (
    <Attachments
      label="Files"
      items={[
        { id: '1', name: 'Brief.pdf' },
        { id: '2', name: 'Logo.svg' },
      ]}
      removeLabel={(item) => 'Remove ' + item.name}
      onRemove={skip}
    />
  ),
  cascader: () => (
    <div class="directory-stack">
      <Cascader
        label="Location"
        nodes={location}
        value="pt"
        placeholder="Country"
      />
      <Tree label="Location" nodes={location} defaultExpanded={['eu']} />
    </div>
  ),
  'command-palette': () => (
    <div class="directory-stack">
      <SearchInput placeholder="Run a command…" value="" onValueChange={skip} />
      <Menu label="Commands">
        <MenuItem>New project</MenuItem>
        <MenuItem>Open file…</MenuItem>
      </Menu>
    </div>
  ),
};
