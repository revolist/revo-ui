// @vitest-environment happy-dom
/** @jsxImportSource preact */
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ColorPicker, type ColorPickerProps } from '../color-picker';
import { meetsContrast } from './color-contrast';
import { areaKeyColor } from './color-area';
import { parseColor } from './color-format';
import { chooseDropdownValue } from '../../../tests/helpers/dropdown.mjs';

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
});

function mount(props: Partial<ColorPickerProps>) {
  const host = document.body.appendChild(document.createElement('div'));
  act(() =>
    render(<ColorPicker variant="picker" label="Accent" {...props} />, host),
  );
  return host;
}

function key(target: Element, init: KeyboardEventInit) {
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    );
  });
}

function type(input: HTMLInputElement, text: string) {
  act(() => {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('picker variant', () => {
  it('names the trigger, area and sliders for assistive technology', () => {
    const host = mount({
      defaultValue: '#ff0000',
      triggerText: 'Pick a color',
    });
    const trigger = host.querySelector('[data-part="trigger"]')!;
    expect(trigger.getAttribute('aria-label')).toBe(
      'Pick a color (Accent: #FF0000)',
    );
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    const dialog = host.querySelector('[role="dialog"]')!;
    expect(dialog.getAttribute('aria-label')).toBe('Accent');
    const thumb = host.querySelector('[role="slider"]')!;
    expect(thumb.getAttribute('aria-roledescription')).toBe('2D slider');
    expect(thumb.getAttribute('aria-valuetext')).toBe(
      'Saturation 100%, Brightness 100%',
    );
    const hue = host.querySelector<HTMLInputElement>(
      '[data-channel="hue"] input',
    )!;
    expect(hue.getAttribute('aria-label')).toBe('Hue');
    expect(hue.getAttribute('aria-valuetext')).toBe('0°');
    const alpha = host.querySelector('[data-channel="alpha"] input')!;
    expect(alpha.getAttribute('aria-valuetext')).toBe('100%');
  });

  it('moves the area with arrow, Shift and Page keys and reports changes', () => {
    const onValueChange = vi.fn();
    const onValueChangeEnd = vi.fn();
    const onChange = vi.fn();
    const host = mount({
      inline: true,
      defaultValue: 'hsb(0, 50%, 50%)',
      onValueChange,
      onValueChangeEnd,
      onChange,
    });
    const thumb = host.querySelector('[role="slider"]')!;
    key(thumb, { key: 'ArrowRight' });
    expect(onValueChange.mock.calls[0][0].value.saturation).toBe(51);
    key(thumb, { key: 'ArrowUp', shiftKey: true });
    expect(onValueChange.mock.calls[1][0].value.brightness).toBe(60);
    key(thumb, { key: 'PageDown' });
    expect(onValueChange.mock.calls[2][0].value.saturation).toBe(41);
    expect(onValueChangeEnd).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith('#995a5a');
    expect(onValueChange.mock.calls[2][0].valueAsString).toBe(
      'rgba(153, 90, 90, 1)',
    );
  });

  it('mirrors the horizontal arrow keys in right-to-left layouts', () => {
    const color = parseColor('hsb(0, 50%, 50%)')!;
    const axes = { x: 'saturation', y: 'brightness', format: 'hsba' } as const;
    const event = { key: 'ArrowRight', shiftKey: false };
    expect(areaKeyColor(color, axes, event, true)!.saturation).toBe(49);
    expect(
      areaKeyColor(color, axes, { key: 'End', shiftKey: false })!.saturation,
    ).toBe(100);
  });

  it('commits typed hex on Enter, keeps alpha, and flags unreadable text', () => {
    const onChange = vi.fn();
    const host = mount({
      trigger: 'input',
      triggerInputs: 'hexa',
      defaultValue: '#00000080',
      onChange,
    });
    const hex = host.querySelector<HTMLInputElement>(
      'input[data-channel="hex"]',
    )!;
    expect(hex.getAttribute('aria-label')).toBe('Accent, Hex');
    type(hex, 'zz');
    key(hex, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    expect(hex.getAttribute('aria-invalid')).toBe('true');
    const error = host.querySelector('[data-part="error"]')!;
    expect(error.textContent).toBe('Enter a valid color');
    expect(error.getAttribute('aria-live')).toBe('polite');
    expect(hex.getAttribute('aria-describedby')).toBe(error.id);
    type(hex, '#3b82f6');
    key(hex, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith('#3b82f680');
    expect(error.textContent).toBe('');
    expect(hex.hasAttribute('aria-invalid')).toBe(false);
  });

  it('reverts an edit with Escape before the popover sees the key', () => {
    const host = mount({ trigger: 'input', defaultValue: '#123456' });
    const hex = host.querySelector<HTMLInputElement>(
      'input[data-channel="hex"]',
    )!;
    type(hex, '#ff');
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      hex.dispatchEvent(escape);
    });
    expect(escape.defaultPrevented).toBe(true);
    expect(hex.value).toBe('#123456');
  });

  it('steps channel fields with arrow keys and reads decimal commas', () => {
    const onValueChange = vi.fn();
    const host = mount({
      inline: true,
      area: false,
      sliders: [],
      inputs: ['hsl'],
      defaultValue: 'hsl(120, 50%, 50%)',
      onValueChange,
    });
    const lightness = host.querySelector<HTMLInputElement>(
      'input[data-channel="lightness"]',
    )!;
    expect(lightness.getAttribute('role')).toBe('spinbutton');
    key(lightness, { key: 'ArrowUp', shiftKey: true });
    expect(onValueChange.mock.calls[0][0].valueAsString).toBe(
      'rgba(102, 204, 102, 1)',
    );
    const saturation = host.querySelector<HTMLInputElement>(
      'input[data-channel="saturation"]',
    )!;
    act(() => saturation.focus());
    type(saturation, '30,4');
    act(() => saturation.blur());
    expect(saturation.value).toBe('30');
  });

  it('shows validation messages and links them to the controls', () => {
    const host = mount({
      trigger: 'input',
      showLabel: true,
      description: 'Used for link text.',
      defaultValue: '#FACC15',
      validate: (color) =>
        meetsContrast(color, '#fff') ? undefined : 'Too light to read',
    });
    const root = host.querySelector('[data-part="root"]')!;
    expect(root.hasAttribute('data-invalid')).toBe(true);
    const error = host.querySelector('[data-part="error"]')!;
    expect(error.textContent).toBe('Too light to read');
    const description = host.querySelector('[data-part="description"]')!;
    const hex = host.querySelector('input[data-channel="hex"]')!;
    expect(hex.getAttribute('aria-describedby')).toBe(
      `${description.id} ${error.id}`,
    );
    expect(host.querySelector('[data-part="label"]')!.textContent).toBe(
      'Accent',
    );
  });

  it('selects swatches as radios and closes when closeOnSelect is set', () => {
    const onValueChangeEnd = vi.fn();
    const host = mount({
      defaultValue: '#3B82F6',
      closeOnSelect: true,
      swatches: [
        { value: '#3B82F6', label: 'Blue' },
        { value: '#EF4444', label: 'Red' },
      ],
      onValueChangeEnd,
    });
    const group = host.querySelector('[role="radiogroup"]')!;
    expect(group.getAttribute('aria-label')).toBe('Color swatches');
    const blue = host.querySelector('[aria-label="Blue"]')!;
    expect(blue.getAttribute('aria-checked')).toBe('true');
    const popover = host.querySelector<HTMLElement>('[popover]')!;
    popover.hidePopover = vi.fn();
    popover.matches = (selector: string) => selector === ':popover-open';
    act(() =>
      host.querySelector<HTMLButtonElement>('[aria-label="Red"]')!.click(),
    );
    expect(onValueChangeEnd.mock.calls[0][0].hex).toBe('#EF4444');
    expect(popover.hidePopover).toHaveBeenCalled();
  });

  it('keeps disabled and read-only pickers from changing', () => {
    const onChange = vi.fn();
    const host = mount({ inline: true, readOnly: true, onChange });
    const thumb = host.querySelector('[role="slider"]')!;
    expect(thumb.getAttribute('aria-readonly')).toBe('true');
    key(thumb, { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
    const disabled = mount({ disabled: true, trigger: 'input' });
    expect(
      disabled.querySelector<HTMLButtonElement>('[data-part="trigger"]')!
        .disabled,
    ).toBe(true);
    expect(
      disabled.querySelector<HTMLInputElement>('input[data-channel="hex"]')!
        .disabled,
    ).toBe(true);
  });

  it('submits the value in the current format and restores it on reset', () => {
    const form = document.body.appendChild(document.createElement('form'));
    act(() =>
      render(
        <ColorPicker
          variant="picker"
          label="Accent"
          name="accent"
          inline
          defaultFormat="hsla"
          defaultValue="#ff0000"
        />,
        form,
      ),
    );
    const field = () => new FormData(form).get('accent');
    expect(field()).toBe('hsla(0, 100%, 50%, 1)');
    key(form.querySelector('[role="slider"]')!, { key: 'ArrowDown' });
    expect(field()).not.toBe('hsla(0, 100%, 50%, 1)');
    act(() => form.reset());
    expect(field()).toBe('hsla(0, 100%, 50%, 1)');
  });

  it('follows a controlled value without losing the hue of grays', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const view = (value: string) =>
      act(() =>
        render(
          <ColorPicker variant="picker" label="Accent" inline value={value} />,
          host,
        ),
      );
    view('#ff0000');
    view('#00ff00');
    const hue = host.querySelector<HTMLInputElement>(
      '[data-channel="hue"] input',
    )!;
    expect(hue.getAttribute('aria-valuetext')).toBe('120°');
  });

  it('switches the text fields with the format select', async () => {
    const onFormatChange = vi.fn();
    const host = mount({
      inline: true,
      formatSelect: true,
      defaultValue: '#10B981',
      onFormatChange,
    });
    const select = host.querySelector<HTMLElement>(
      '[data-part="format-select"] [role="combobox"]',
    )!;
    expect(host.querySelector('select')).toBeNull();
    expect(select.getAttribute('aria-label')).toBe('Color format');
    expect(host.querySelector('[data-row="rgba"]')).not.toBeNull();
    await chooseDropdownValue(select, 'hsla');
    expect(onFormatChange).toHaveBeenCalledWith('hsla');
    expect(host.querySelector('[data-row="hsla"]')).not.toBeNull();
  });

  it('closes an open format list with Escape before the popover', () => {
    const host = mount({ formatSelect: true });
    const popover = host.querySelector<HTMLElement>('[popover]')!;
    popover.hidePopover = vi.fn();
    popover.matches = (selector: string) => selector === ':popover-open';
    const select = popover.querySelector<HTMLElement>('[role="combobox"]')!;
    act(() => select.click());
    expect(select.getAttribute('aria-expanded')).toBe('true');
    key(select, { key: 'Escape' });
    expect(select.getAttribute('aria-expanded')).toBe('false');
    expect(popover.hidePopover).not.toHaveBeenCalled();
    key(select, { key: 'Escape' });
    expect(popover.hidePopover).toHaveBeenCalled();
  });

  it('keeps the palette variant as the default', () => {
    const host = mount({ variant: undefined, value: '#e53935' });
    expect(host.querySelector('.rv-format-color-picker')).not.toBeNull();
    expect(host.querySelector('[data-variant="picker"]')).toBeNull();
  });
});
