import {
  Avatar,
  SharedResourcePicker,
  ColorPalette,
  ColorPicker,
  FieldGroup,
  FieldRow,
  FieldRemoveButton,
  TypographyControls,
  ComparisonPreview,
  IconChoiceGroup,
  InspectorSection,
  TextInput,
  CollapsibleSection,
} from '@revolist/ui/preact';
import { type Demo, toggle, text, number, choice } from './model';
import { charts } from './data-charts';
import { feedback } from './data-feedback';
import { workflows } from './data-workflows';

const icon =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M2 4h12M2 8h8M2 12h10"/></svg>';
const center =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M2 4h12M4 8h8M3 12h10"/></svg>';
const typographyIcons = {
  bold: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 13V3h4a2.5 2.5 0 0 1 0 5H5m4 0a2.5 2.5 0 0 1 0 5H5"/></svg>',
  italic:
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M7 3h6M3 13h6m-3 0L10 3"/></svg>',
  underline:
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M4 2v6a4 4 0 0 0 8 0V2M3 14h10"/></svg>',
  strike:
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M12 5c0-4-8-4-8 0 0 3 8 2 8 6 0 4-8 4-8 0M2 8h12"/></svg>',
};

const resources = [
  { id: 'alex', name: 'Alex Kim' },
  { id: 'sam', name: 'Sam Lee' },
  { id: 'jordan', name: 'Jordan Bell' },
];

export const data: Record<string, Demo> = {
  avatar: {
    title: 'Project owner',
    detail: 'Set the initials, shape and size of the owner avatar.',
    fields: [
      text('name', 'Name', 'Alex Kim'),
      number('size', 'Size', 40, 20, 72),
      toggle('square', 'Rectangular', false),
    ],
    render: (p) => (
      <Avatar
        value={p.name}
        label={p.name}
        size={p.size}
        rectangular={p.square}
      />
    ),
    workspace: (p) => p.name,
  },
  'resource-picker': {
    title: 'Report collaborators',
    detail: 'Search for people and select who can edit this report.',
    fields: [
      text('label', 'Group label', 'Collaborators'),
      text('placeholder', 'Search placeholder', 'Find a teammate'),
      toggle('showJordan', 'Include Jordan Bell', true),
    ],
    render: (p, set) => (
      <SharedResourcePicker
        resources={p.showJordan ? resources : resources.slice(0, 2)}
        selectedResourceIds={p.selected ?? ['alex']}
        onChange={(selected) => set({ selected })}
        text={{
          groupAriaLabel: p.label,
          searchPlaceholder: p.placeholder,
          searchAriaLabel: 'Search teammates',
          emptyResources: 'No teammates',
          emptySearch: 'No matches',
        }}
      />
    ),
    workspace: (p) => {
      const selected: string[] = p.selected ?? ['alex'];
      const available = p.showJordan ? resources : resources.slice(0, 2);
      const names = available
        .filter(({ id }) => selected.includes(id))
        .map(({ name }) => name);
      return names.join(', ') || 'No collaborators selected';
    },
  },
  'color-palette': {
    title: 'Report accent',
    detail: 'Choose a preset color using the swatches.',
    fields: [
      toggle('includeDefault', 'Include default', true),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <ColorPalette
        value={p.color ?? null}
        ariaLabel="Report accent"
        defaultLabel="Default"
        colorAriaLabel={(option) => option.label}
        includeDefault={p.includeDefault}
        disabled={p.disabled}
        onChange={(color) => set({ color })}
      />
    ),
    workspace: (p) => p.color ?? 'Default accent',
  },
  'color-picker': {
    title: 'Brand color',
    detail: 'Edit a color using its swatch, area and channel controls.',
    fields: [
      toggle('alpha', 'Show opacity', true),
      toggle('inline', 'Inline editor', false),
      toggle('readOnly', 'Read only', false),
    ],
    render: (p, set) => (
      <ColorPicker
        variant="picker"
        label="Brand color"
        trigger="input"
        value={p.color ?? '#4f46e5'}
        alpha={p.alpha}
        inline={p.inline}
        readOnly={p.readOnly}
        onValueChange={(color) => set({ color: color.valueAsString })}
      />
    ),
    workspace: (p) => p.color ?? '#4f46e5',
  },
  'field-group': {
    title: 'Report dimensions',
    detail: 'Edit the group heading or remove a dimension.',
    fields: [
      text('heading', 'Heading', 'Dimensions'),
      toggle('showRegion', 'Include Region', true),
    ],
    render: (p, set) => (
      <FieldGroup heading={p.heading}>
        <FieldRow>Product</FieldRow>
        {p.showRegion && (
          <FieldRow>
            Region{' '}
            <FieldRemoveButton
              locale={{ ariaLabel: 'Remove Region' }}
              onClick={() => set({ showRegion: false })}
            />
          </FieldRow>
        )}
      </FieldGroup>
    ),
  },
  'typography-controls': {
    title: 'Report heading style',
    detail: 'Change the font and style of a heading.',
    fields: [
      text('sample', 'Heading text', 'Quarterly forecast'),
      number('fontSize', 'Font size', 20, 10, 36),
      toggle('bold', 'Bold', false),
      toggle('italic', 'Italic', false),
    ],
    render: (p, set) => (
      <TypographyControls
        value={{
          fontSize: p.fontSize,
          fontFamily: p.fontFamily,
          bold: p.bold,
          italic: p.italic,
          underline: p.underline,
          strike: p.strike,
        }}
        fonts={['Arial', 'Georgia', 'monospace']}
        labels={{
          fontFamily: 'Font',
          defaultFont: 'Default',
          fontSize: 'Size',
          typographySection: 'Style',
          bold: 'Bold',
          italic: 'Italic',
          underline: 'Underline',
          strike: 'Strikethrough',
        }}
        icons={typographyIcons}
        onChange={set}
      />
    ),
    workspace: (p) => {
      const lines = [p.underline && 'underline', p.strike && 'line-through']
        .filter(Boolean)
        .join(' ');
      return (
        <span
          style={{
            fontSize: p.fontSize,
            fontFamily: p.fontFamily,
            fontWeight: p.bold ? 700 : 400,
            fontStyle: p.italic ? 'italic' : 'normal',
            textDecoration: lines,
          }}
        >
          {p.sample}
        </span>
      );
    },
  },
  'comparison-preview': {
    title: 'Number formatting',
    detail: 'Compare the stored value with its formatted display.',
    fields: [
      text('original', 'Original value', '125803.5'),
      text('formatted', 'Formatted value', '$125,803.50'),
      toggle('visual', 'Visual preview', true),
    ],
    render: (p) => (
      <ComparisonPreview
        originalValue={p.original}
        formatted={p.formatted}
        visual={p.visual}
        labels={{
          title: 'Currency preview',
          original: 'Original',
          formatted: 'Formatted',
          hint: 'Display shown in the report',
        }}
      />
    ),
  },
  'icon-choice-group': {
    title: 'Heading alignment',
    detail: 'Choose how the report heading aligns.',
    fields: [
      choice('alignment', 'Alignment', ['left', 'center'], 'left'),
      text('sample', 'Heading text', 'Quarterly forecast'),
    ],
    render: (p, set) => (
      <IconChoiceGroup
        ariaLabel="Heading alignment"
        value={p.alignment}
        onChange={(alignment) => set({ alignment })}
        options={[
          { value: 'left', label: 'Left', icon },
          { value: 'center', label: 'Center', icon: center },
        ]}
      />
    ),
    workspace: (p) => <div style={{ textAlign: p.alignment }}>{p.sample}</div>,
  },
  'inspector-section': {
    title: 'Report metadata',
    detail: 'Expand a section to inspect its fields.',
    fields: [
      text('title', 'Section title', 'Metadata'),
      text('owner', 'Owner', 'Alex Kim'),
    ],
    render: (p, set) => (
      <InspectorSection
        title={p.title}
        icon={icon}
        expandLabel="Expand"
        collapseLabel="Collapse"
      >
        <TextInput
          aria-label="Owner"
          value={p.owner}
          onValueChange={(owner) => set({ owner })}
        />
      </InspectorSection>
    ),
  },
  'collapsible-section': {
    title: 'Shipping details',
    detail: 'Reveal additional delivery information.',
    fields: [
      text('title', 'Section title', 'Delivery details'),
      text(
        'content',
        'Section content',
        'Standard shipping takes 3–5 business days.',
      ),
    ],
    render: (p) => (
      <CollapsibleSection title={p.title}>{p.content}</CollapsibleSection>
    ),
  },
  ...charts,
  ...feedback,
  ...workflows,
};
