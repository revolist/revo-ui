import {
  Button,
  FilterBar,
  FormField,
  HighlightedTextInput,
  InlineFieldGroup,
  NumberInput,
  NumberStepper,
  SearchActionBar,
  SearchInput,
  Textarea,
  TextInput,
} from '@revolist/ui/preact';
import { type Demo, choice, number, text, toggle } from './model';

const names = ['Atlas', 'Northstar', 'Horizon'];
const matches = (query: string) =>
  names
    .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
    .join(' · ') || 'No matches';
const draftFilters = [
  { id: 'status', label: 'Status', value: 'Open' },
  { id: 'owner', label: 'Owner', value: 'Alex Kim' },
] as const;

const issues = [
  { title: 'Update the release notes', status: 'Open', owner: 'Alex Kim' },
  { title: 'Verify the migration', status: 'Open', owner: 'Sam Lee' },
  { title: 'Approve the draft', status: 'Closed', owner: 'Alex Kim' },
];

function matchingIssues(
  query: string,
  active: (typeof draftFilters)[number][],
) {
  const keyword = query.trim().toLowerCase();
  return (
    issues
      .filter((issue) =>
        active.every((filter) => issue[filter.id] === filter.value),
      )
      .filter((issue) => issue.title.toLowerCase().includes(keyword))
      .map((issue) => issue.title)
      .join(' · ') || 'No matching issues'
  );
}

export const inputFields = {
  'text-input': {
    title: 'New project',
    detail: 'Enter the name that teammates will see',
    fields: [
      text('value', 'Value', ''),
      text('placeholder', 'Placeholder', 'New project'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <TextInput
        aria-label="Project name"
        value={p.value}
        placeholder={p.placeholder}
        disabled={p.disabled}
        onValueChange={(value) => set({ value })}
      />
    ),
  },
  'search-input': {
    title: 'Find a project',
    detail: 'Filter the workspace projects by name',
    fields: [
      text('value', 'Query', ''),
      text('placeholder', 'Placeholder', 'Search projects'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <SearchInput
        aria-label="Search projects"
        value={p.value}
        placeholder={p.placeholder}
        disabled={p.disabled}
        onValueChange={(value) => set({ value })}
      />
    ),
    workspace: (p) => <small aria-live="polite">{matches(p.value)}</small>,
  },
  textarea: {
    title: 'Project brief',
    detail: 'Write a description for the project',
    fields: [
      text('value', 'Value', ''),
      number('rows', 'Rows', 3, 2, 8),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <Textarea
        aria-label="Description"
        value={p.value}
        rows={p.rows}
        disabled={p.disabled}
        onValueChange={(value) => set({ value })}
      />
    ),
  },
  'filter-bar': {
    title: 'Issue filters',
    detail: 'Remove individual filters or clear the current view',
    fields: [
      toggle('status', 'Show status filter', true),
      toggle('owner', 'Show owner filter', true),
      text('search', 'Search', ''),
    ],
    render: (p, set) => (
      <FilterBar
        label="Issue filters"
        filters={draftFilters.filter((filter) => p[filter.id])}
        removeLabel={(filter) => `Remove ${filter.label}`}
        onRemove={(id) => set({ [id]: false })}
        search={p.search}
        onSearchChange={(search) => set({ search })}
        onClear={() => set({ status: false, owner: false })}
      />
    ),
    workspace: (p) => (
      <small aria-live="polite">
        {matchingIssues(
          p.search,
          draftFilters.filter((filter) => p[filter.id]),
        )}
      </small>
    ),
  },
  'form-field': {
    title: 'Project settings',
    detail: 'Pair a field with its label and instructions',
    fields: [
      text('label', 'Label', 'Project name'),
      text('hint', 'Hint', 'Use a name teammates can recognize.'),
      text('value', 'Value', 'Atlas'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <FormField label={p.label} hint={p.hint}>
        <TextInput
          value={p.value}
          disabled={p.disabled}
          onValueChange={(value) => set({ value })}
        />
      </FormField>
    ),
  },
  'highlighted-text-input': {
    title: 'Calculated field',
    detail: 'Edit a formula with inline highlighting',
    fields: [
      text('value', 'Expression', 'SUM(Cost)'),
      toggle('highlight', 'Highlight functions', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <HighlightedTextInput
        aria-label="Expression"
        value={p.value}
        rows={2}
        highlight={
          p.highlight
            ? String(p.value)
                .split(/(\b[A-Z]+(?=\())/)
                .map((token, index) =>
                  index % 2 ? <mark key={index}>{token}</mark> : token,
                )
            : p.value
        }
        disabled={p.disabled}
        onInput={(event) => set({ value: event.currentTarget.value })}
      />
    ),
  },
  'inline-field-group': {
    title: 'Contact details',
    detail: 'Edit related fields as a named group',
    fields: [
      text('first', 'First name', 'Alex'),
      text('last', 'Last name', 'Kim'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <InlineFieldGroup label="Contact name">
        <TextInput
          aria-label="First name"
          value={p.first}
          disabled={p.disabled}
          onValueChange={(first) => set({ first })}
        />
        <TextInput
          aria-label="Last name"
          value={p.last}
          disabled={p.disabled}
          onValueChange={(last) => set({ last })}
        />
      </InlineFieldGroup>
    ),
  },
  'number-input': {
    title: 'Order quantity',
    detail: 'Enter the number of items to order',
    fields: [
      number('value', 'Quantity', 5, 0, 100),
      choice('step', 'Step', ['1', '5', '10'], '1'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <NumberInput
        aria-label="Quantity"
        min={0}
        max={100}
        value={p.value}
        step={Number(p.step)}
        disabled={p.disabled}
        onValueChange={(value) => set({ value })}
      />
    ),
  },
  'number-stepper': {
    title: 'Reserved seats',
    detail: 'Add or remove seats from a reservation',
    fields: [
      number('value', 'Seats', 4, 0, 30),
      number('step', 'Step', 1, 1, 5),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <NumberStepper
        label="Seats"
        min={0}
        max={30}
        value={p.value}
        step={p.step}
        increaseLabel="Add seats"
        decreaseLabel="Remove seats"
        disabled={p.disabled}
        onChange={(value) => set({ value })}
      />
    ),
  },
  'search-action-bar': {
    title: 'Project toolbar',
    detail: 'Find projects and reset the search from the same toolbar',
    fields: [
      text('value', 'Query', 'Atlas'),
      text('placeholder', 'Placeholder', 'Search projects'),
      toggle('showClear', 'Show clear action', true),
    ],
    render: (p, set) => (
      <SearchActionBar
        aria-label="Search projects"
        value={p.value}
        placeholder={p.placeholder}
        onValueChange={(value) => set({ value })}
        actions={
          p.showClear && (
            <Button disabled={!p.value} onClick={() => set({ value: '' })}>
              Clear
            </Button>
          )
        }
      />
    ),
    workspace: (p) => <small aria-live="polite">{matches(p.value)}</small>,
  },
} satisfies Record<string, Demo>;
