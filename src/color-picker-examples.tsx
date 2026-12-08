import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button, ColorPicker, meetsContrast } from '@revolist/ui/preact';
import { Example } from './catalog';

const swatches = [
  { value: '#EF4444', label: 'Red' },
  { value: '#F97316', label: 'Orange' },
  { value: '#EAB308', label: 'Yellow' },
  { value: '#22C55E', label: 'Green' },
  { value: '#06B6D4', label: 'Cyan' },
  { value: '#3B82F6', label: 'Blue' },
  { value: '#8B5CF6', label: 'Violet' },
  { value: '#EC4899', label: 'Pink' },
  { value: '#F43F5E', label: 'Rose' },
];

/** Popover and trigger layouts. Panel-only layouts live in the inline examples. */
export function ColorPickerExamples() {
  return (
    <>
      <Example title="Popover with swatch picker">
        <ColorPicker
          variant="picker"
          label="Accent color"
          triggerText="Pick a color"
          defaultValue="#E05D44"
          sliders={['hue']}
          eyeDropper={false}
          swatches={swatches}
        />
      </Example>
      <InputTriggerExamples />
      <ContrastValidationExample />
      <Example title="Popover sliders only">
        <ColorPicker
          variant="picker"
          label="Highlight"
          trigger="swatch"
          defaultValue="hsla(262, 83%, 58%, 0.8)"
          format="hsla"
          area={false}
          eyeDropper={false}
          sliders={['hue', 'saturation', 'lightness', 'alpha']}
          sliderLabels
        />
      </Example>
      <Example title="Popover with channel editing">
        <ColorPicker
          variant="picker"
          label="Text color"
          triggerText="Text color"
          defaultFormat="hsla"
          sliders={['hue']}
          inputs={['hsl']}
        />
      </Example>
      <ControlledPickerExample />
      <PickerStateExamples />
    </>
  );
}

function ContrastValidationExample() {
  return (
    <Example title="Input validation">
      <ColorPicker
        variant="picker"
        label="Color"
        showLabel
        trigger="input"
        defaultValue="#FACC15"
        alpha={false}
        description="Used for link text on white pages."
        validate={(color) =>
          meetsContrast(color, '#ffffff')
            ? undefined
            : 'Too light to read as text on a white background'
        }
      />
    </Example>
  );
}

function ControlledPickerExample() {
  const [value, setValue] = useState('rgba(235, 94, 65, 1)');
  const [open, setOpen] = useState(false);
  return (
    <Example title="Controlled value and open state">
      <div class="catalog-row">
        <ColorPicker
          variant="picker"
          label="Series color"
          value={value}
          open={open}
          onOpenChange={setOpen}
          onValueChange={(details) => setValue(details.valueAsString)}
          swatches={swatches}
          closeOnSelect
        />
        <Button onClick={() => setValue('#3B82F6')}>Reset to blue</Button>
      </div>
      <output aria-label="Selected color">{value}</output>
    </Example>
  );
}

/** Text-field triggers: hex alone, hex with opacity, and a static preview. */
function InputTriggerExamples() {
  return (
    <>
      <Example title="Input with popover">
        <ColorPicker
          variant="picker"
          label="Brand color"
          trigger="input"
          defaultValue="#65A30D"
          format="hsla"
        />
      </Example>

      <Example title="Input compact">
        <ColorPicker
          variant="picker"
          label="Fill"
          trigger="input"
          triggerInputs="hexa"
          defaultValue="#2563EB99"
          format="hsla"
          showDots
          sliders={['hue', 'saturation', 'lightness', 'alpha']}
        />
      </Example>

      <Example title="Input with swatch preview">
        <ColorPicker
          variant="picker"
          label="Border color"
          trigger="input"
          defaultValue="#0EA5E9"
          area={false}
          sliders={[]}
        />
      </Example>
    </>
  );
}

/** Disabled pickers skip the tab order; read-only ones stay focusable. */
function PickerStateExamples() {
  return (
    <Example title="Disabled and read-only pickers">
      <div class="catalog-row">
        <ColorPicker
          variant="picker"
          label="Locked color"
          trigger="input"
          defaultValue="#64748B"
          disabled
        />
        <ColorPicker
          variant="picker"
          label="Approved color"
          triggerText="Approved"
          defaultValue="#16A34A"
          readOnly
        />
      </div>
    </Example>
  );
}
