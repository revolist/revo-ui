import { Select } from '@revolist/ui/select';

import {
  Combobox,
  Dropdown,
  LookupField,
  MultiSelect,
} from '@revolist/ui/preact';
import { type Demo, choice, text, toggle } from './model';

const projects = ['Atlas', 'Northstar', 'Horizon'];
const source = projects.map((value) => ({ value, label: value }));

export const pickerFields = {
  combobox: {
    title: 'Find a project',
    detail: 'Start typing to narrow the project options',
    fields: [
      choice('value', 'Selected project', projects, 'Atlas'),
      text('placeholder', 'Placeholder', 'Choose a project'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <Combobox
        source={source}
        value={p.value}
        disabled={p.disabled}
        placeholder={p.placeholder}
        config={{ ariaLabel: 'Project' }}
        onChange={(value) => set({ value })}
      />
    ),
  },
  dropdown: {
    title: 'Project selection',
    detail: 'Select the project to open',
    fields: [
      choice('value', 'Selected project', projects, 'Atlas'),
      toggle('search', 'Search options', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <Dropdown
        source={source}
        value={p.value}
        config={{ ariaLabel: 'Project', search: p.search }}
        disabled={p.disabled}
        onChange={(value) => set({ value })}
      />
    ),
  },
  'lookup-field': {
    title: 'Linked project',
    detail: 'Search records and commit a linked project',
    fields: [
      text('label', 'Search label', 'Find a project'),
      toggle('autoApply', 'Auto-apply', false),
      toggle('required', 'Require a project', true),
    ],
    render: (p, set) => (
      <LookupField
        initial={p.project ?? null}
        context={null}
        options={{
          autoApply: p.autoApply,
          required: p.required,
          text: { label: p.label, searchLabel: p.label },
          dataSource: {
            search: async ({ query }) => ({
              items: source.filter((project) =>
                project.label.toLowerCase().includes(query.toLowerCase()),
              ),
            }),
            resolve: async ({ ids }) =>
              source.filter((project) => ids.includes(project.value)),
          },
        }}
        apply={(project) => set({ project })}
        cancel={() =>
          set({ project: p.project ?? null, revision: (p.revision ?? 0) + 1 })
        }
        key={p.revision ?? 0}
      />
    ),
    workspace: (p) => (
      <small aria-live="polite">{p.project || 'No project linked'}</small>
    ),
  },
  'multi-select': {
    title: 'Projects in the report',
    detail: 'Include any number of projects',
    fields: [
      text('placeholder', 'Placeholder', 'Choose projects'),
      choice('display', 'Selected display', ['tags', 'count'], 'tags'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <MultiSelect
        source={source}
        value={p.selected ?? ['Atlas']}
        placeholder={p.placeholder}
        disabled={p.disabled}
        config={{ ariaLabel: 'Projects', selectedDisplay: p.display }}
        onChange={(selected) => set({ selected })}
      />
    ),
    workspace: (p) => (
      <small aria-live="polite">
        {(p.selected ?? ['Atlas']).join(' · ') || 'No projects selected'}
      </small>
    ),
  },
  select: {
    title: 'Default project',
    detail: 'Choose which project opens when you sign in',
    fields: [
      text('label', 'Accessible label', 'Default project'),
      choice('value', 'Selected project', projects, 'Atlas'),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <Select
        aria-label={p.label}
        value={p.value}
        disabled={p.disabled}
        onValueChange={(value) => set({ value })}
      >
        {projects.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </Select>
    ),
  },
} satisfies Record<string, Demo>;
