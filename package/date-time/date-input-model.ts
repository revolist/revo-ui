import {
  endOfMonth,
  isValidIsoDate,
  type DateEntrySegment,
  type ISODateString,
} from '@revolist/ui-dates';

export type DateInputDraft = Record<DateEntrySegment, string>;

export const dateSegmentWidths: Record<DateEntrySegment, number> = {
  month: 2,
  day: 2,
  year: 4,
};

export function dateInputDraft(value?: string | null): DateInputDraft {
  if (!value || !isValidIsoDate(value) || value.startsWith('0000-'))
    return { year: '', month: '', day: '' };
  const [year, month, day] = value.split('-');
  return { year, month, day };
}

export function dateInputValue(draft: DateInputDraft): ISODateString | null {
  if (
    draft.year.length !== 4 ||
    Number(draft.year) === 0 ||
    !draft.month ||
    !draft.day
  )
    return null;
  const iso = `${draft.year}-${draft.month.padStart(2, '0')}-${draft.day.padStart(2, '0')}`;
  return isValidIsoDate(iso) ? iso : null;
}

export function dateSegmentMaximum(
  segment: DateEntrySegment,
  draft: DateInputDraft,
): number {
  if (segment === 'year') return 9999;
  if (segment === 'month') return 12;
  const month = Number(draft.month);
  if (month < 1 || month > 12) return 31;
  const year =
    draft.year.length === 4 && Number(draft.year) ? draft.year : '2000';
  return Number(
    endOfMonth(`${year}-${draft.month.padStart(2, '0')}-01`).slice(-2),
  );
}

const pageSteps: Record<DateEntrySegment, number> = {
  year: 5,
  month: 2,
  day: 7,
};

export function stepDateInput(
  draft: DateInputDraft,
  segment: DateEntrySegment,
  key: string,
): DateInputDraft | undefined {
  const isPage = key === 'PageUp' || key === 'PageDown';
  const up = key === 'ArrowUp' || key === 'PageUp';
  if (
    !up &&
    key !== 'ArrowDown' &&
    key !== 'PageDown' &&
    key !== 'Home' &&
    key !== 'End'
  )
    return;
  const max = dateSegmentMaximum(segment, draft);
  const current = Number(draft[segment]);
  const step = isPage ? pageSteps[segment] : 1;
  let next = up ? 1 : max;
  if (key === 'Home') next = 1;
  else if (key === 'End') next = max;
  else if (current >= 1 && current <= max)
    next = ((current - 1 + (up ? step : -step) + max) % max) + 1;
  const updated = {
    ...draft,
    [segment]: String(next).padStart(dateSegmentWidths[segment], '0'),
  };
  if (segment !== 'day' && updated.day) {
    const maxDay = dateSegmentMaximum('day', updated);
    if (Number(updated.day) > maxDay) updated.day = String(maxDay);
  }
  return updated;
}

export function isDateSegmentComplete(
  segment: DateEntrySegment,
  digits: string,
): boolean {
  return (
    digits.length === dateSegmentWidths[segment] ||
    (digits.length === 1 &&
      ((segment === 'month' && Number(digits) > 1) ||
        (segment === 'day' && Number(digits) > 3)))
  );
}
