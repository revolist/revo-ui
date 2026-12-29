import { h } from 'preact';
import {
  Button,
  Switch,
  TextInput,
  NumberStepper,
  SegmentedSwitch,
} from '@revolist/ui/preact';
import { Select } from '@revolist/ui/select';
import type { Demo, Property, Settings } from './model';
import { PlaygroundIcon, type ButtonSettings } from '../playground-samples';

function ChoiceField({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: string[];
  change: (value: string) => void;
}) {
  const items = options.map((option) => ({
    label: option.charAt(0).toUpperCase() + option.slice(1),
    value: option,
  }));
  const compact =
    items.length <= 3 && items.every((item) => item.label.length <= 8);
  return (
    <div class="playground-field">
      <span>{label}</span>
      {compact ? (
        <SegmentedSwitch
          className="playground-choice"
          ariaLabel={label}
          role="radiogroup"
          value={value}
          options={items}
          onChange={change}
        />
      ) : (
        <Select aria-label={label} value={value} onValueChange={change}>
          {items.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}

type FieldValue = Property['initial'];

function DemoField({
  field,
  value,
  change,
}: {
  field: Property;
  value: unknown;
  change: (value: FieldValue) => void;
}) {
  const { label, initial, min, max, step, options } = field;
  if (typeof initial === 'boolean') {
    return (
      <Switch
        className="playground-switch"
        label={label}
        labelPosition="before"
        checked={typeof value === 'boolean' ? value : initial}
        onChange={change}
      />
    );
  }
  if (typeof initial === 'number') {
    return (
      <div class="playground-field">
        <span>{label}</span>
        <NumberStepper
          decreaseLabel={`Decrease ${label}`}
          increaseLabel={`Increase ${label}`}
          label={label}
          value={typeof value === 'number' ? value : initial}
          min={min}
          max={max}
          step={step}
          onChange={change}
        />
      </div>
    );
  }
  const text = typeof value === 'string' ? value : initial;
  if (options) {
    return (
      <ChoiceField
        label={label}
        value={text}
        options={options}
        change={change}
      />
    );
  }
  return (
    <label class="playground-field">
      {label}
      <TextInput value={text} maxLength={70} onValueChange={change} />
    </label>
  );
}

function DemoFields({
  demo,
  settings,
  update,
}: {
  demo: Demo;
  settings: Settings;
  update: (patch: Settings) => void;
}) {
  return (
    <>
      {demo.fields.map((field) => (
        <DemoField
          key={field.key}
          field={field}
          value={settings[field.key]}
          change={(value) => update({ [field.key]: value })}
        />
      ))}
    </>
  );
}

const variants: { label: string; value: ButtonSettings['variant'] }[] = [
  { label: 'Primary', value: 'primary' },
  { label: 'Solid', value: 'solid' },
  { label: 'Outline', value: 'default' },
];
const sizes: { label: string; value: ButtonSettings['size'] }[] = [
  { label: 'Small', value: 'compact' },
  { label: 'Default', value: 'default' },
  { label: 'Large', value: 'large' },
];
type CommonProps = {
  demo?: Demo;
  settings: ButtonSettings;
};

function ButtonFields({
  settings,
  update,
}: Pick<CommonProps, 'settings'> & {
  update: (settings: Partial<ButtonSettings>) => void;
}) {
  return (
    <>
      <label class="playground-field">
        Label
        <TextInput
          value={settings.label}
          maxLength={26}
          onValueChange={(label) => update({ label })}
        />
      </label>
      <div class="playground-field">
        <span>Variant</span>
        <SegmentedSwitch
          className="playground-choice"
          ariaLabel="Variant"
          role="radiogroup"
          value={settings.variant}
          options={variants}
          onChange={(variant) => update({ variant })}
        />
      </div>
      <div class="playground-field">
        <span>Size</span>
        <SegmentedSwitch
          className="playground-choice"
          ariaLabel="Size"
          role="radiogroup"
          value={settings.size}
          options={sizes}
          onChange={(size) => update({ size })}
        />
      </div>
    </>
  );
}

const disabledField = { field: 'disabled', label: 'Disabled' } as const;
const buttonSwitches = [
  { field: 'icon', label: 'Leading icon' },
  { field: 'rounded', label: 'Rounded' },
  disabledField,
  { field: 'busy', label: 'Busy' },
] as const;

export function PlaygroundProperties({
  demo,
  settings,
  update,
  reset,
}: CommonProps & {
  update: (settings: Partial<ButtonSettings>) => void;
  reset: () => void;
}) {
  return (
    <aside class="playground-properties" aria-label="Properties">
      <div class="playground-row playground-properties-header">
        <h2>Properties</h2>
        <Button
          aria-label="Reset properties"
          title="Reset properties"
          variant="ghost"
          size="compact"
          onClick={reset}
        >
          <PlaygroundIcon name="reset" />
        </Button>
      </div>
      {demo ? (
        <DemoFields demo={demo} settings={settings} update={update} />
      ) : (
        <ButtonFields settings={settings} update={update} />
      )}
      {!demo &&
        buttonSwitches.map(({ field, label }) => (
          <Switch
            key={field}
            className="playground-switch"
            label={label}
            labelPosition="before"
            checked={settings[field]}
            onChange={(checked) => update({ [field]: checked })}
          />
        ))}
    </aside>
  );
}
