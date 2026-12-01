import { render } from 'preact';
import { useState } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateInput, type DateInputProps } from './date-input';
import {
  dateInputDraft,
  dateInputValue,
  dateSegmentMaximum,
  stepDateInput,
} from './date-input-model';

describe('segmented date values', () => {
  it('accepts civil dates and preserves invalid or incomplete drafts', () => {
    expect(dateInputValue({ year: '2024', month: '2', day: '29' })).toBe(
      '2024-02-29',
    );
    expect(dateInputValue({ year: '2023', month: '02', day: '29' })).toBeNull();
    expect(dateInputValue({ year: '23', month: '02', day: '15' })).toBeNull();
  });

  it('wraps within the active segment and clamps the day after a month or year step', () => {
    const january = dateInputDraft('2024-01-31');
    const february = stepDateInput(january, 'month', 'ArrowUp')!;
    expect(dateInputValue(february)).toBe('2024-02-29');
    expect(dateInputValue(stepDateInput(february, 'year', 'ArrowUp')!)).toBe(
      '2025-02-28',
    );
    expect(dateInputValue(stepDateInput(february, 'day', 'ArrowUp')!)).toBe(
      '2024-02-01',
    );
    expect(dateSegmentMaximum('day', dateInputDraft('9999-12-01'))).toBe(31);
    expect(dateInputValue(stepDateInput(january, 'month', 'PageDown')!)).toBe(
      '2024-11-30',
    );
  });
});

describe('DateInput', () => {
  const host = document.createElement('div');
  afterEach(() => {
    act(() => render(null, host));
    host.remove();
  });

  const day = () => host.querySelector<HTMLInputElement>('[data-part="day"]')!;
  const enterDay = (value: string) => {
    act(() => {
      day().value = value;
      day().dispatchEvent(new InputEvent('input', { bubbles: true }));
    });
  };

  it('keeps an invalid draft through a controlled callback and follows external dates', () => {
    const change = vi.fn();
    let setExternal: (value: string) => void;
    function Example() {
      const [value, setValue] = useState<string | null>('2024-02-29');
      setExternal = setValue;
      return (
        <DateInput
          label="Date"
          name="date"
          value={value}
          onValueChange={(next) => {
            change(next);
            setValue(next);
          }}
        />
      );
    }
    document.body.append(host);
    act(() => render(<Example />, host));
    enterDay('30');
    expect(change).toHaveBeenLastCalledWith(null);
    expect(day().value).toBe('30');
    enterDay('28');
    expect(change).toHaveBeenLastCalledWith('2024-02-28');
    act(() => setExternal('2025-01-01'));
    expect(day().value).toBe('01');
  });

  it('keeps an out-of-range date visible and only submits allowed dates', () => {
    document.body.append(host);
    act(() =>
      render(
        <form>
          <DateInput
            label="Date"
            name="date"
            defaultValue="2024-02-20"
            min="2024-02-10"
            max="2024-02-21"
            text={{ outOfRange: 'Choose a business date.' }}
          />
        </form>,
        host,
      ),
    );
    const form = host.querySelector('form')!;
    const month = host.querySelector<HTMLInputElement>('[data-part="month"]')!;
    enterDay('22');
    expect(day().value).toBe('22');
    expect(month.validationMessage).toBe('Choose a business date.');
    expect(new FormData(form).get('date')).toBe('');
    enterDay('21');
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get('date')).toBe('2024-02-21');
  });

  it('accepts localized digits and announces host-provided segment labels', () => {
    document.body.append(host);
    const props: DateInputProps = {
      label: 'تاريخ',
      locale: 'ar-EG',
      defaultValue: '2024-02-20',
      text: { day: 'اليوم', month: 'الشهر', year: 'السنة' },
      onValueChange: vi.fn(),
    };
    act(() => render(<DateInput {...props} />, host));
    expect(day().getAttribute('aria-label')).toBe('اليوم');
    enterDay('٢٥');
    expect(day().value).toBe('25');
    expect(props.onValueChange).toHaveBeenCalledWith('2024-02-25');
  });
});
