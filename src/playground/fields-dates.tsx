import {
  Calendar,
  CalendarNavigator,
  CalendarPicker,
  DateInput,
  DatePicker,
  DateRangePicker,
  DateTimeField,
  MiniCalendar,
  TemporalPicker,
} from '@revolist/ui/preact';
import { type Demo, choice, number, text, toggle } from './model';

const referenceDate = '2026-11-20';
const month = '2026-11-01';
const range = { from: '2026-11-20', to: '2026-11-22' } as const;

export const dateFields = {
  calendar: {
    title: 'Release calendar',
    detail: 'Find a date for the next release',
    fields: [
      toggle('weekNumbers', 'Show week numbers', false),
      toggle('outsideDays', 'Show outside days', true),
      toggle('navigation', 'Show navigation', true),
    ],
    render: (p, set) => (
      <Calendar
        month={p.month ?? month}
        focusedDate={p.focused ?? referenceDate}
        selection={{
          from: p.date ?? referenceDate,
          to: p.date ?? referenceDate,
        }}
        referenceDate={referenceDate}
        showWeekNumber={p.weekNumbers}
        showOutsideDays={p.outsideDays}
        showNavigation={p.navigation}
        onMonthChange={(month) => set({ month })}
        onFocusedDateChange={(focused) => set({ focused })}
        onSelect={(date) => set({ date })}
      />
    ),
  },
  'calendar-navigator': {
    title: 'Planning period',
    detail: 'Move between planning periods or jump to today',
    fields: [
      number('stepDays', 'Days per step', 7, 1, 31),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <CalendarNavigator
        today={referenceDate}
        value={p.value ?? '2026-11-13'}
        stepDays={p.stepDays}
        calendar={{ disabled: p.disabled }}
        onChange={(value) => set({ value })}
      />
    ),
  },
  'calendar-picker': {
    title: 'Review date',
    detail: 'Select the day the report should be reviewed',
    fields: [
      choice(
        'captionLayout',
        'Caption',
        ['label', 'dropdown', 'dropdown-months', 'dropdown-years'],
        'label',
      ),
      toggle('weekNumbers', 'Show week numbers', false),
      toggle('allowOutside', 'Select outside days', false),
    ],
    render: (p, set) => (
      <CalendarPicker
        selected={p.date === null ? undefined : (p.date ?? referenceDate)}
        defaultMonth={month}
        referenceDate={referenceDate}
        captionLayout={p.captionLayout}
        showWeekNumber={p.weekNumbers}
        showOutsideDays
        allowOutsideMonthSelection={p.allowOutside}
        onSelectionChange={(date) => set({ date: date ?? null })}
      />
    ),
  },
  'date-picker': {
    title: 'Delivery deadline',
    detail: 'Type a date or select one using the calendar',
    fields: [
      text('label', 'Label', 'Deadline'),
      toggle('required', 'Required', false),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <DatePicker
        label={p.label}
        openLabel="Choose deadline"
        value={p.date === null ? undefined : (p.date ?? referenceDate)}
        referenceDate={referenceDate}
        required={p.required}
        disabled={p.disabled}
        onChange={(date) => set({ date: date ?? null })}
      />
    ),
  },
  'date-range-picker': {
    title: 'Reporting period',
    detail: 'Choose the first and last day included in the report',
    fields: [
      text('label', 'Label', 'Reporting period'),
      toggle('required', 'Required', false),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <DateRangePicker
        label={p.label}
        fromLabel="Start"
        toLabel="End"
        openLabel="Choose reporting dates"
        value={p.range === null ? undefined : (p.range ?? range)}
        referenceDate={referenceDate}
        disabled={p.disabled}
        required={p.required}
        onChange={(range) => set({ range })}
        onClear={() => set({ range: null })}
      />
    ),
  },
  'mini-calendar': {
    title: 'Delivery day',
    detail: 'Choose from nearby dates or page to another week',
    fields: [
      text('label', 'Accessible label', 'Delivery day'),
      number('days', 'Days per page', 5, 3, 7),
      choice('locale', 'Locale', ['en-US', 'en-GB', 'fr-FR'], 'en-US'),
    ],
    render: (p, set) => (
      <MiniCalendar
        label={p.label}
        referenceDate={referenceDate}
        value={p.value ?? referenceDate}
        days={p.days}
        locale={p.locale}
        onValueChange={(value) => set({ value })}
      />
    ),
  },
  'date-input': {
    title: 'Invoice date',
    detail: 'Edit the day, month, and year directly',
    fields: [
      text('label', 'Accessible label', 'Invoice date'),
      choice('locale', 'Locale', ['en-US', 'en-GB', 'ja-JP'], 'en-US'),
      toggle('disabled', 'Disabled', false),
      toggle('required', 'Required', false),
    ],
    render: (p, set) => (
      <DateInput
        label={p.label}
        value={p.value === null ? null : (p.value ?? referenceDate)}
        locale={p.locale}
        disabled={p.disabled}
        required={p.required}
        onValueChange={(value) => set({ value })}
      />
    ),
  },
  'time-picker': {
    title: 'Reminder time',
    detail: 'Choose the time of day to send a reminder',
    fields: [
      choice('timeFormat', 'Time format', ['12h', '24h'], '12h'),
      toggle('timeInput', 'Enable typed time', true),
    ],
    render: (p, set) => (
      <TemporalPicker
        kind="time"
        value={p.value ?? '09:30'}
        timeFormat={p.timeFormat}
        timeInput={p.timeInput}
        onChange={(value) => set({ value })}
      />
    ),
  },
  'date-and-time-picker': {
    title: 'Maintenance window',
    detail: 'Schedule the start of planned maintenance',
    fields: [
      choice('timeFormat', 'Time format', ['12h', '24h'], '24h'),
      toggle('dateInput', 'Enable typed date', true),
    ],
    render: (p, set) => (
      <TemporalPicker
        kind="datetime"
        value={p.value ?? '2026-11-20T09:30'}
        timeFormat={p.timeFormat}
        dateInput={p.dateInput}
        calendar={{ referenceDate }}
        onChange={(value) => set({ value })}
      />
    ),
  },
  'date-time-field': {
    title: 'Publish schedule',
    detail: 'Set the date and time for a scheduled release',
    fields: [
      text('label', 'Accessible label', 'Publish at'),
      toggle('required', 'Required', false),
      toggle('disabled', 'Disabled', false),
    ],
    render: (p, set) => (
      <DateTimeField
        kind="datetime"
        aria-label={p.label}
        value={p.value ?? '2026-11-20T09:30'}
        required={p.required}
        disabled={p.disabled}
        onValueChange={(value) => set({ value })}
      />
    ),
  },
} satisfies Record<string, Demo>;
