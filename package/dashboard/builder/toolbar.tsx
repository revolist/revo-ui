import { h } from 'preact';
import { useId, useState } from 'preact/hooks';
import {
  Button,
  SegmentedControl,
  Tabs,
  Toolbar,
  ToolbarGroup,
} from '../../controls';
import { Input } from '../../native-control';
import type { DashboardDocument, DashboardSection } from '../model';
import { Choice } from './fields';
import { sectionTabId } from './state';
import type { ApplyCommands } from './card';
import type {
  DashboardBuilderContext,
  DashboardBuilderMode,
  DashboardBuilderProps,
  DashboardBuilderSource,
} from './types';

interface MainToolbarProps extends Pick<
  DashboardBuilderProps,
  'toolbar' | 'templates'
> {
  context: DashboardBuilderContext;
  palette: boolean;
  togglePalette(): void;
  setMode(mode: DashboardBuilderMode): void;
  apply: ApplyCommands;
  run(fn: () => void): boolean;
  sectionId?: string;
  modeLocked?: boolean;
}

function TemplatePicker({ templates, context, run }: MainToolbarProps) {
  if (!templates?.length) {
    return null;
  }
  return (
    <Choice
      label="Apply template"
      placeholder="Choose a template"
      value=""
      items={templates.map(({ id, title }) => ({ value: id, label: title }))}
      change={(id) => {
        const template = templates.find((item) => item.id === id);
        if (template) {
          run(() =>
            context.dashboard.restore({
              ...template.document,
              id: context.document.id,
            }),
          );
        }
      }}
    />
  );
}

function EditorControls(props: MainToolbarProps) {
  const {
    context: { dashboard },
    palette,
    togglePalette,
    apply,
    run,
    sectionId,
  } = props;
  return (
    <ToolbarGroup label="Dashboard editing">
      <Button size="compact" aria-expanded={palette} onClick={togglePalette}>
        Add widget
      </Button>
      <Button
        size="compact"
        disabled={!dashboard.canUndo()}
        onClick={() => run(() => dashboard.undo())}
      >
        Undo
      </Button>
      <Button
        size="compact"
        disabled={!dashboard.canRedo()}
        onClick={() => run(() => dashboard.redo())}
      >
        Redo
      </Button>
      <Button
        size="compact"
        onClick={() => apply([{ action: 'arrange', sectionId }])}
      >
        Arrange
      </Button>
      <TemplatePicker {...props} />
    </ToolbarGroup>
  );
}

export function BuilderToolbar(props: MainToolbarProps) {
  const { context, setMode, toolbar, modeLocked } = props;
  const { mode } = context;
  return (
    <Toolbar label="Dashboard controls">
      <ToolbarGroup label="Dashboard mode">
        <SegmentedControl
          ariaLabel="Dashboard mode"
          value={mode}
          disabled={modeLocked}
          options={[
            { value: 'view', label: 'View' },
            { value: 'edit', label: 'Edit' },
            { value: 'presentation', label: 'Present' },
          ]}
          onChange={setMode}
        />
      </ToolbarGroup>
      {mode === 'edit' && <EditorControls {...props} />}
      {toolbar?.(context)}
    </Toolbar>
  );
}

export function DashboardFilters({
  document,
  sources,
  apply,
}: {
  document: DashboardDocument;
  sources: readonly DashboardBuilderSource[];
  apply: ApplyCommands;
}) {
  const fields = sources.flatMap(
    (source) => source.filters?.map((field) => ({ ...field, source })) ?? [],
  );
  return fields.length ? (
    <div
      class="rv-dashboard-builder-filters"
      role="group"
      aria-label="Dashboard filters"
    >
      {fields.map(({ source, field, label, choices }) => {
        const id = `${source.id}:${field}`;
        const filter = document.filters?.find((item) => item.id === id);
        return (
          <Choice
            key={id}
            label={label}
            placeholder="All"
            value={typeof filter?.value === 'string' ? filter.value : ''}
            items={choices}
            change={(value) => {
              const filters = (document.filters ?? []).filter(
                (item) => item.id !== id,
              );
              if (value) {
                filters.push({
                  id,
                  field,
                  source: source.id,
                  operator: 'eq',
                  value,
                });
              }
              apply([{ action: 'filters', filters }]);
            }}
          />
        );
      })}
    </div>
  ) : null;
}

type SectionEditorProps = {
  sections: readonly DashboardSection[];
  section?: DashboardSection;
  apply: ApplyCommands;
  select(id?: string): void;
};

function NewSection({ sections, apply, select }: SectionEditorProps) {
  const id = useId();
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);
  function add(event: SubmitEvent) {
    event.preventDefault();
    const title = name.trim();
    if (!title) {
      return;
    }
    const id = globalThis.crypto.randomUUID();
    if (
      apply([{ action: 'sections', sections: [...sections, { id, title }] }])
    ) {
      select(id);
      setName('');
      setOpen(false);
    }
  }
  if (!open) {
    return (
      <Button
        size="compact"
        aria-expanded={false}
        onClick={() => setOpen(true)}
      >
        Add section
      </Button>
    );
  }
  return (
    <form class="rv-dashboard-builder-inline" onSubmit={add}>
      <label for={id}>Section name</label>
      <Input
        id={id}
        autoFocus
        value={name}
        onInput={(event) => setName(event.currentTarget.value)}
      />
      <Button type="submit" size="compact" disabled={!name.trim()}>
        Create
      </Button>
      <Button type="button" size="compact" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}

function SectionEditor(props: SectionEditorProps) {
  const { sections, section, apply } = props;
  return (
    <div class="rv-dashboard-builder-actions">
      <NewSection {...props} />
      {section && (
        <Button
          size="compact"
          aria-expanded={!section.collapsed}
          onClick={() =>
            apply([
              {
                action: 'sections',
                sections: sections.map((item) =>
                  item.id === section.id
                    ? { ...item, collapsed: !item.collapsed }
                    : item,
                ),
              },
            ])
          }
        >
          {section.collapsed ? 'Expand section' : 'Collapse section'}
        </Button>
      )}
    </div>
  );
}

export function DashboardSections({
  sections,
  section,
  editable,
  panel,
  apply,
  select,
}: {
  sections: readonly DashboardSection[];
  section?: DashboardSection;
  editable: boolean;
  panel: string;
  apply: ApplyCommands;
  select(id?: string): void;
}) {
  return (
    <div class="rv-dashboard-builder-sections">
      {sections.length > 0 && (
        <Tabs
          ariaLabel="Dashboard sections"
          value={section?.id ?? ''}
          options={[
            {
              value: '',
              label: 'Overview',
              id: sectionTabId(panel),
              ariaControls: panel,
            },
            ...sections.map((item) => ({
              value: item.id,
              label: item.title,
              id: sectionTabId(panel, item.id),
              ariaControls: panel,
            })),
          ]}
          onChange={(id) => select(id || undefined)}
        />
      )}
      {editable && <SectionEditor {...{ sections, section, apply, select }} />}
    </div>
  );
}
