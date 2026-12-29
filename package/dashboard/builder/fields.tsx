import { h } from 'preact';
import { useId } from 'preact/hooks';
import { Input, Select } from '../../native-control';
import type { DashboardConfig, DashboardDataBinding } from '../model';
import type {
  DashboardBuilderChoice,
  DashboardBuilderField,
  DashboardBuilderSource,
} from './types';

export function Choice({
  label,
  value,
  items,
  change,
  placeholder,
}: {
  label: string;
  value: string;
  items: readonly DashboardBuilderChoice[];
  change(value: string): void;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div class="rv-dashboard-builder-field">
      <label id={id}>{label}</label>
      <Select aria-labelledby={id} value={value} onValueChange={change}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {items.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

function EditorField({
  field,
  config,
  change,
}: {
  field: DashboardBuilderField;
  config: DashboardConfig;
  change(config: DashboardConfig): void;
}) {
  const value = config[field.key];
  if (field.kind === 'select') {
    return (
      <Choice
        label={field.label}
        value={typeof value === 'string' ? value : ''}
        items={field.choices}
        placeholder="Choose an option"
        change={(next) => change({ ...config, [field.key]: next })}
      />
    );
  }
  if (field.kind === 'checkbox') {
    return (
      <label class="rv-dashboard-builder-check">
        <Input
          type="checkbox"
          checked={value === true}
          onChange={(event) =>
            change({ ...config, [field.key]: event.currentTarget.checked })
          }
        />
        {field.label}
      </label>
    );
  }
  return (
    <label class="rv-dashboard-builder-field">
      {field.label}
      <Input
        type={field.kind}
        value={
          typeof value === 'string' || typeof value === 'number' ? value : ''
        }
        onInput={(event) => {
          const { value, valueAsNumber } = event.currentTarget;
          const next = field.kind === 'number' ? valueAsNumber : value;
          if (typeof next === 'string' || Number.isFinite(next)) {
            change({ ...config, [field.key]: next });
          } else {
            const { [field.key]: _unset, ...remaining } = config;
            change(remaining);
          }
        }}
      />
    </label>
  );
}

export function ConfigFields({
  fields,
  config,
  change,
}: {
  fields: readonly DashboardBuilderField[];
  config: DashboardConfig;
  change(config: DashboardConfig): void;
}) {
  return (
    <>
      {fields.map((field) => (
        <EditorField
          key={field.key}
          field={field}
          config={config}
          change={change}
        />
      ))}
    </>
  );
}

export function DataFields({
  binding,
  sources,
  change,
}: {
  binding?: DashboardDataBinding;
  sources: readonly DashboardBuilderSource[];
  change(binding: DashboardDataBinding | undefined): void;
}) {
  const source = sources.find((item) => item.id === binding?.source);
  return (
    <>
      <Choice
        label="Data source"
        placeholder="No data source"
        value={binding?.source ?? ''}
        items={sources.map(({ id, title }) => ({ value: id, label: title }))}
        change={(id) => change(id ? { source: id } : undefined)}
      />
      {binding && source && (
        <MappingFields binding={binding} source={source} change={change} />
      )}
    </>
  );
}

function MappingFields({
  binding,
  source,
  change,
}: {
  binding: DashboardDataBinding;
  source: DashboardBuilderSource;
  change(binding: DashboardDataBinding): void;
}) {
  const fields = [
    { key: 'dimensions', label: 'Group by', placeholder: 'No grouping' },
    { key: 'measures', label: 'Measure', placeholder: 'Default measure' },
  ] as const;
  return (
    <>
      {fields.map(({ key, label, placeholder }) => {
        const items = source[key];
        return items?.length ? (
          <Choice
            key={key}
            label={label}
            placeholder={placeholder}
            value={binding[key]?.[0] ?? ''}
            items={items}
            change={(value) =>
              change({ ...binding, [key]: value ? [value] : [] })
            }
          />
        ) : null;
      })}
    </>
  );
}
