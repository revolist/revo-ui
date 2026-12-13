/** Generic duration text parsing and formatting for standalone input controls. */

/** Unit selected by a standalone duration input. */
export type DurationUnit =
  | 'minute'
  | 'hour'
  | 'day'
  | 'week'
  | 'month'
  | 'quarter'
  | 'year';

export interface ParsedDuration {
  readonly value: number;
  readonly unit: DurationUnit;
  readonly elapsed: boolean;
}

export interface ParseDurationOptions {
  readonly defaultUnit?: DurationUnit;
  readonly allowElapsed?: boolean;
}

/** Unit text by plural category, such as `{ one: 'Tag', other: 'Tage' }`. */
export type DurationUnitLabel = Partial<Record<Intl.LDMLPluralRule, string>> & {
  readonly other: string;
};

export interface FormatDurationValueOptions {
  readonly elapsed?: boolean;
  /** Maximum digits shown after the decimal separator. Defaults to 1. */
  readonly maximumFractionDigits?: number;
  /**
   * BCP 47 locale for the number and plural rules. Without it, numbers use
   * plain `String()` output and English singular/plural selection.
   */
  readonly locale?: string;
  /** Translated unit text; missing units fall back to English. */
  readonly unitLabels?: Partial<Record<DurationUnit, DurationUnitLabel>>;
  /** Word placed before the unit for elapsed durations. Defaults to `elapsed`. */
  readonly elapsedLabel?: string;
}

const UNIT_ALIASES: Readonly<Record<string, DurationUnit>> = {
  m: 'minute',
  min: 'minute',
  mins: 'minute',
  minute: 'minute',
  minutes: 'minute',
  h: 'hour',
  hr: 'hour',
  hrs: 'hour',
  hour: 'hour',
  hours: 'hour',
  d: 'day',
  day: 'day',
  days: 'day',
  w: 'week',
  wk: 'week',
  wks: 'week',
  week: 'week',
  weeks: 'week',
  mo: 'month',
  mon: 'month',
  mons: 'month',
  month: 'month',
  months: 'month',
  q: 'quarter',
  qr: 'quarter',
  qtr: 'quarter',
  qtrs: 'quarter',
  quarter: 'quarter',
  quarters: 'quarter',
  y: 'year',
  yr: 'year',
  yrs: 'year',
  year: 'year',
  years: 'year',
};

const UNIT_LABELS: Record<DurationUnit, readonly [string, string]> = {
  minute: ['minute', 'minutes'],
  hour: ['hour', 'hours'],
  day: ['day', 'days'],
  week: ['week', 'weeks'],
  month: ['month', 'months'],
  quarter: ['quarter', 'quarters'],
  year: ['year', 'years'],
};

function resolveMaximumFractionDigits(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(20, Math.max(0, Math.floor(value)))
    : 1;
}

export function parseDuration(
  input: unknown,
  options?: ParseDurationOptions,
): ParsedDuration | null {
  const defaultUnit = options?.defaultUnit ?? 'day';
  if (typeof input === 'number') {
    return Number.isFinite(input) && input >= 0
      ? { value: input, unit: defaultUnit, elapsed: false }
      : null;
  }
  if (typeof input !== 'string') return null;

  const text = input.trim().toLowerCase();
  if (!text) return null;
  const match = text.match(/^([+]?(?:\d+(?:\.\d+)?|\.\d+))\s*(.*)$/);
  if (!match) return null;

  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 0) return null;

  let suffix = match[2].trim().replace(/\s+/g, ' ');
  let elapsed = false;
  if (suffix.startsWith('elapsed ')) {
    elapsed = true;
    suffix = suffix.slice('elapsed '.length).trim();
  } else if (
    suffix.startsWith('e') &&
    suffix.length > 1 &&
    UNIT_ALIASES[suffix.slice(1)]
  ) {
    elapsed = true;
    suffix = suffix.slice(1);
  }

  if (elapsed && options?.allowElapsed === false) return null;
  const unit = suffix ? UNIT_ALIASES[suffix] : defaultUnit;
  return unit ? { value, unit, elapsed } : null;
}

/** Returns true when text explicitly contains a unit rather than a bare number. */
export function hasDurationUnitToken(input: unknown): boolean {
  return (
    typeof input === 'string' &&
    !/^\s*[+]?(?:\d+(?:\.\d+)?|\.\d+)\s*$/.test(input)
  );
}

function roundedDuration(value: number, maximumFractionDigits: number): number {
  return Number(
    value.toFixed(resolveMaximumFractionDigits(maximumFractionDigits)),
  );
}

const numberFormats = new Map<string, Intl.NumberFormat>();
const pluralRules = new Map<string, Intl.PluralRules>();

function cached<T>(cache: Map<string, T>, key: string, create: () => T): T {
  let value = cache.get(key);
  if (!value) {
    value = create();
    cache.set(key, value);
  }
  return value;
}

function formatLocalizedNumber(
  value: number,
  locale: string,
  maximumFractionDigits: number,
): string {
  const digits = resolveMaximumFractionDigits(maximumFractionDigits);
  return cached(numberFormats, `${locale}|${digits}`, () =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }),
  ).format(value);
}

function resolveUnitLabel(
  value: number,
  unit: DurationUnit,
  options: FormatDurationValueOptions | undefined,
): string {
  const english = UNIT_LABELS[unit];
  const isOne = Math.abs(Math.abs(value) - 1) < 1e-9;
  const translated = options?.unitLabels?.[unit];
  if (!translated) return isOne ? english[0] : english[1];
  const category = options?.locale
    ? cached(pluralRules, options.locale, () =>
        new Intl.PluralRules(options.locale),
      ).select(value)
    : isOne
      ? 'one'
      : 'other';
  return translated[category] ?? translated.other;
}

export function formatDurationValue(
  value: number,
  unit: DurationUnit,
  options?: FormatDurationValueOptions,
): string {
  const fractionDigits = options?.maximumFractionDigits ?? 1;
  const normalized = roundedDuration(value, fractionDigits);
  const label = resolveUnitLabel(normalized, unit, options);
  const number = options?.locale
    ? formatLocalizedNumber(normalized, options.locale, fractionDigits)
    : String(normalized);
  const elapsed = options?.elapsed
    ? `${options.elapsedLabel ?? 'elapsed'} `
    : '';
  return `${number} ${elapsed}${label}`;
}
