// @vitest-environment happy-dom
import { h, render } from 'preact';
import { afterEach, expect, it } from 'vitest';
import { PreactRangeSlider } from './preact';

afterEach(() => render(null, document.body));
it('names editable range bounds as textboxes and disables them with the handles', () => {
  render(
    <PreactRangeSlider
      min={0}
      max={100}
      fromValue={20}
      toValue={80}
      showRangeInputs
      disabled
      fromAriaLabel="Minimum amount"
      toAriaLabel="Maximum amount"
      onRangeChange={() => {}}
    />,
    document.body,
  );
  const inputs = [
    ...document.querySelectorAll<HTMLInputElement>('input[type="text"]'),
  ];
  expect(inputs.map((input) => input.getAttribute('aria-label'))).toEqual([
    'Minimum amount',
    'Maximum amount',
  ]);
  for (const input of inputs) {
    expect(input.disabled).toBe(true);
    expect(input.hasAttribute('aria-valuemin')).toBe(false);
    expect(input.hasAttribute('aria-valuemax')).toBe(false);
  }
});

it('uses the configured scale for both editable bounds', () => {
  const changes: Array<{ fromValue: number; toValue: number }> = [];
  render(
    <PreactRangeSlider
      min={2}
      max={241}
      fromValue={2}
      toValue={241}
      scaleFactor={1}
      showRangeInputs
      onRangeChange={(range) => changes.push(range)}
    />,
    document.body,
  );
  const inputs =
    document.querySelectorAll<HTMLInputElement>('input[type="text"]');
  inputs[1].value = '6';
  inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
  expect(changes.at(-1)).toEqual({ fromValue: 2, toValue: 6 });
  inputs[0].value = '3';
  inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
  expect(changes.at(-1)).toEqual({ fromValue: 3, toValue: 6 });
});
