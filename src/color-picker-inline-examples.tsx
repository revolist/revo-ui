import { h } from 'preact';
import { useState } from 'preact/hooks';
import { Button, ColorPicker } from '@revolist/ui/preact';
import { Example } from './catalog';

/** Pickers rendered in place, without a trigger or popover. */
export function ColorPickerInlineExamples() {
  return (
    <>
      <ChannelLayoutExamples />
      <Example title="Input channel">
        <ColorPicker
          variant="picker"
          inline
          label="Channel values"
          defaultValue="#0485F7"
          area={false}
          sliders={[]}
          eyeDropper={false}
          inputs={['rgb', 'hsb', 'hsl', 'hexa']}
        />
      </Example>
      <Example title="Inline with swatches">
        <ColorPicker
          variant="picker"
          inline
          label="Theme color"
          defaultValue="#3B82F6"
          labels={{ swatches: 'Theme swatches' }}
          swatches={[
            { value: '#3B82F6', label: 'Blue' },
            { value: '#EF4444', label: 'Red' },
            { value: '#F59E0B', label: 'Amber' },
            { value: '#22C55E', label: 'Green' },
          ]}
        />
      </Example>
      <Example title="Format select">
        <ColorPicker
          variant="picker"
          inline
          label="Gradient stop"
          defaultValue="#10B981"
          formatSelect
          inputs={['hexa']}
        />
      </Example>
      <ColorPickerFormExample />
    </>
  );
}

function ColorPickerFormExample() {
  const [submitted, setSubmitted] = useState('Not submitted yet');
  return (
    <Example title="Color picker in a form">
      <form
        style={{ display: 'grid', gap: '12px', justifyItems: 'start' }}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSubmitted(String(data.get('accent')));
        }}
      >
        <ColorPicker
          variant="picker"
          label="Brand accent"
          showLabel
          name="accent"
          required
          trigger="input"
          defaultValue="#7C3AED"
          defaultFormat="hsla"
        />
        <div class="catalog-row">
          <Button type="submit" variant="primary">
            Save
          </Button>
          <Button type="reset">Reset</Button>
        </div>
        <output aria-label="Submitted color">{submitted}</output>
      </form>
    </Example>
  );
}

/** Alternative channel layouts for the area and sliders. */
function ChannelLayoutExamples() {
  return (
    <>
      <Example title="Area channels">
        <ColorPicker
          variant="picker"
          inline
          label="Overlay"
          defaultValue="rgba(29, 78, 216, 0.7)"
          xChannel="hue"
          yChannel="alpha"
          showDots
          sliders={['brightness']}
          eyeDropper={false}
        />
      </Example>

      <Example title="Vertical sliders">
        <ColorPicker
          variant="picker"
          inline
          label="Vertical channels"
          defaultValue="#DB2777"
          area={false}
          eyeDropper={false}
          sliders={['hue', 'saturation', 'brightness', 'alpha']}
          sliderOrientation="vertical"
        />
      </Example>
    </>
  );
}
