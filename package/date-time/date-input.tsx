/** @jsxRuntime automatic */
/** @jsxImportSource preact */
import {
  dateEntrySegments,
  normalizeDateEntryDigits,
  parseDateEntry,
  type DateEntryOptions,
  type DateEntrySegment,
  type ISODateString,
} from '@revolist/ui-dates';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ClassPreset } from '../presets/types';
import {
  dateInputDraft,
  dateInputValue,
  dateSegmentMaximum,
  dateSegmentWidths,
  isDateSegmentComplete,
  stepDateInput,
  type DateInputDraft,
} from './date-input-model';

export interface DateInputText {
  month: string;
  day: string;
  year: string;
  monthPlaceholder: string;
  dayPlaceholder: string;
  yearPlaceholder: string;
  required: string;
  invalid: string;
  outOfRange: string;
}

export interface DateInputProps {
  /** ISO date (YYYY-MM-DD), or null for an empty controlled field. */
  value?: string | null;
  /** Initial ISO date for an uncontrolled field. */
  defaultValue?: string | null;
  /** Emits a complete, in-range ISO date, or null when the draft ceases to be valid. */
  onValueChange?: (value: ISODateString | null) => void;
  /** Numeric display order. Defaults to the given or browser locale. */
  format?: DateEntryOptions['format'];
  /** BCP 47 locale used for date order, separators, and digit recognition. */
  locale?: string;
  /** Earliest accepted ISO date, inclusive. */
  min?: string;
  /** Latest accepted ISO date, inclusive. */
  max?: string;
  /** The form entry uses ISO format independently of the display order. */
  name?: string;
  /** Require a complete date before form submission. */
  required?: boolean;
  /** Disable the field and omit it from form submission. */
  disabled?: boolean;
  /** Keep the field focusable and submittable while blocking edits. */
  readOnly?: boolean;
  /** Mark the segments invalid for host validation. */
  invalid?: boolean;
  /** Override the segment labels, mask placeholders, and validation messages. */
  text?: Partial<DateInputText>;
  /** Accessible name for the date group. */
  label?: string;
  /** Accessible name for the group, taking precedence over label. */
  'aria-label'?: string;
  /** ID of visible text that names the date group. */
  'aria-labelledby'?: string;
  /** IDs of explanatory text or validation messages for the group. */
  'aria-describedby'?: string;
  /** DOM ID for the date group. */
  id?: string;
  /** Additional CSS classes for the date group. */
  className?: string;
  /** Portable class preset applied to the date group. */
  preset?: ClassPreset;
}

const defaultText: DateInputText = {
  month: 'Month',
  day: 'Day',
  year: 'Year',
  monthPlaceholder: 'MM',
  dayPlaceholder: 'DD',
  yearPlaceholder: 'YYYY',
  required: 'Enter a date.',
  invalid: 'Enter a complete, valid date.',
  outOfRange: 'Enter a date within the allowed range.',
};

/** Type, paste, or step the segments of a Gregorian date in a single form field. */
export function DateInput({
  value,
  defaultValue,
  onValueChange,
  format = 'locale',
  locale,
  min,
  max,
  name,
  required,
  disabled,
  readOnly,
  invalid,
  text,
  label,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  id,
  className,
  preset,
}: DateInputProps) {
  const options = useMemo(() => ({ format, locale }), [format, locale]);
  const { parts, segments } = useMemo(() => {
    const parts = dateEntrySegments(options);
    return {
      parts,
      segments: parts.flatMap(({ type }) => (type === 'literal' ? [] : [type])),
    };
  }, [options]);
  const labels = { ...defaultText, ...text };
  const [initialDraft] = useState(() => dateInputDraft(defaultValue));
  const [draft, setDraft] = useState(() =>
    value === undefined ? initialDraft : dateInputDraft(value),
  );
  const currentDraft = useRef(draft);
  const lastEmitted = useRef<ISODateString | null>();
  const [attempted, setAttempted] = useState(false);
  const inputs = useRef<Partial<Record<DateEntrySegment, HTMLInputElement>>>(
    {},
  );
  const minDate = dateInputValue(dateInputDraft(min));
  const maxDate = dateInputValue(dateInputDraft(max));
  const acceptedValue = (date: ISODateString | null) =>
    date && (!minDate || date >= minDate) && (!maxDate || date <= maxDate)
      ? date
      : null;

  const storeDraft = (next: DateInputDraft) => {
    currentDraft.current = next;
    setDraft(next);
  };
  useLayoutEffect(() => {
    if (value === undefined) return;
    const external = dateInputDraft(value);
    if (dateInputValue(external) !== lastEmitted.current) storeDraft(external);
    lastEmitted.current = undefined;
  }, [value]);

  const parsedDate = dateInputValue(draft);
  const committed = acceptedValue(parsedDate);
  const hasDraft = segments.some((segment) => draft[segment]);
  const complete = draft.year.length === 4 && !!draft.month && !!draft.day;
  const error = committed
    ? ''
    : hasDraft
      ? parsedDate
        ? labels.outOfRange
        : labels.invalid
      : required
        ? labels.required
        : '';
  const shownInvalid = invalid || ((attempted || complete) && !!error);
  const first = segments[0];
  useLayoutEffect(() => {
    const input = inputs.current[first];
    input?.setCustomValidity(error);
    return () => input?.setCustomValidity('');
  }, [first, error]);

  useLayoutEffect(() => {
    const form = inputs.current[first]?.form;
    if (!form) return;
    let mounted = true;
    const reset = (event: Event) =>
      queueMicrotask(() => {
        if (!mounted || event.defaultPrevented) return;
        const next = value === undefined ? initialDraft : dateInputDraft(value);
        for (const segment of segments) {
          const input = inputs.current[segment];
          if (input) input.value = next[segment];
        }
        lastEmitted.current = undefined;
        storeDraft(next);
        setAttempted(false);
      });
    form.addEventListener('reset', reset);
    return () => {
      mounted = false;
      form.removeEventListener('reset', reset);
    };
  }, [first, initialDraft, segments, value]);

  const update = (next: DateInputDraft) => {
    const previous = acceptedValue(dateInputValue(currentDraft.current));
    const nextValue = acceptedValue(dateInputValue(next));
    storeDraft(next);
    if (previous !== nextValue) {
      lastEmitted.current = nextValue;
      onValueChange?.(nextValue);
    }
  };
  const focusSegment = (index: number) =>
    inputs.current[segments[index]]?.focus();
  const insertDigits = (
    input: HTMLInputElement,
    segment: DateEntrySegment,
    raw: string,
  ) => {
    const digits = normalizeDateEntryDigits(raw, options)
      .replace(/[^0-9]/g, '')
      .slice(0, dateSegmentWidths[segment]);
    const filled = isDateSegmentComplete(segment, digits);
    const display = filled
      ? digits.padStart(dateSegmentWidths[segment], '0')
      : digits;
    if (input.value !== display) input.value = display;
    const previous = currentDraft.current[segment];
    if (display !== previous)
      update({ ...currentDraft.current, [segment]: display });
    if (filled) focusSegment(segments.indexOf(segment) + 1);
  };

  return (
    <div
      id={id}
      class={['rv-date-input', className, preset?.className]
        .filter(Boolean)
        .join(' ')}
      data-part="root"
      data-disabled={disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      role="group"
      aria-label={ariaLabel ?? label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={shownInvalid || undefined}
      onFocusOut={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setAttempted(true);
      }}
    >
      {parts.map(({ type, value: literal }, position) => {
        if (type === 'literal')
          return (
            <span
              key={position}
              class="rv-date-input__separator"
              aria-hidden="true"
            >
              {literal}
            </span>
          );
        const index = segments.indexOf(type);
        const limit = dateSegmentMaximum(type, draft);
        const number = Number(draft[type]);
        return (
          <input
            key={type}
            ref={(element) => {
              if (element) inputs.current[type] = element;
              else delete inputs.current[type];
            }}
            class="rv-date-input__segment"
            data-part={type}
            style={{
              '--rv-date-segment-width': `${dateSegmentWidths[type]}ch`,
            }}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            role="spinbutton"
            aria-label={labels[type]}
            aria-valuemin={1}
            aria-valuemax={limit}
            aria-valuenow={number >= 1 && number <= limit ? number : undefined}
            aria-valuetext={draft[type] || labels[`${type}Placeholder`]}
            aria-invalid={shownInvalid || undefined}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            placeholder={labels[`${type}Placeholder`]}
            value={draft[type]}
            onInvalid={() => setAttempted(true)}
            onFocus={(event) => event.currentTarget.select()}
            onBlur={() => {
              const digits = currentDraft.current[type];
              if (type !== 'year' && digits.length === 1 && Number(digits) > 0)
                update({
                  ...currentDraft.current,
                  [type]: digits.padStart(2, '0'),
                });
            }}
            onBeforeInput={(event) => {
              const input = event as InputEvent;
              if (
                !input.isComposing &&
                input.inputType === 'insertText' &&
                input.data &&
                !/^[0-9]+$/.test(normalizeDateEntryDigits(input.data, options))
              )
                event.preventDefault();
            }}
            onInput={(event) => {
              if (!(event as unknown as InputEvent).isComposing)
                insertDigits(
                  event.currentTarget,
                  type,
                  event.currentTarget.value,
                );
            }}
            onCompositionEnd={(event) =>
              insertDigits(event.currentTarget, type, event.currentTarget.value)
            }
            onPaste={(event) => {
              const pasted = event.clipboardData?.getData('text');
              if (!pasted || disabled || readOnly) return;
              event.preventDefault();
              const date = parseDateEntry(pasted, options);
              if (date && !date.startsWith('0000-')) {
                update(dateInputDraft(date));
                return;
              }
              const digits = normalizeDateEntryDigits(pasted.trim(), options);
              if (/^[0-9]+$/.test(digits))
                insertDigits(event.currentTarget, type, digits);
            }}
            onKeyDown={(event) => {
              if (
                event.isComposing ||
                event.altKey ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey
              )
                return;
              const { key } = event;
              const input = event.currentTarget;
              if (key === 'ArrowLeft' || key === 'ArrowRight') {
                const rtl =
                  input.ownerDocument.defaultView?.getComputedStyle(
                    input.parentElement!,
                  ).direction === 'rtl';
                const direction = key === 'ArrowRight' ? 1 : -1;
                event.preventDefault();
                event.stopPropagation();
                focusSegment(index + direction * (rtl ? -1 : 1));
                return;
              }
              if (readOnly || disabled) return;
              if (key === 'Backspace' || key === 'Delete') {
                event.preventDefault();
                event.stopPropagation();
                const digits = currentDraft.current[type];
                if (!digits) focusSegment(index - 1);
                else {
                  const remaining = digits.slice(0, -1);
                  update({ ...currentDraft.current, [type]: remaining });
                  input.value = remaining;
                }
                return;
              }
              if (
                parts.some(
                  (part) =>
                    part.type === 'literal' && part.value.trim() === key,
                )
              ) {
                event.preventDefault();
                event.stopPropagation();
                focusSegment(index + 1);
                return;
              }
              const stepped = stepDateInput(currentDraft.current, type, key);
              if (stepped) {
                event.preventDefault();
                event.stopPropagation();
                update(stepped);
                input.value = stepped[type];
                input.select();
              }
            }}
          />
        );
      })}
      {name && (
        <input
          type="hidden"
          name={name}
          disabled={disabled}
          value={committed ?? ''}
        />
      )}
    </div>
  );
}
