import { describe, expect, it } from 'vitest';
import { parseDuration, formatDurationValue } from './duration';
describe('duration input values', () => {
  it('parses short, long, minute, and elapsed duration input', () => {
    expect(parseDuration('5 hrs')).toEqual({
      value: 5,
      unit: 'hour',
      elapsed: false,
    });
    expect(parseDuration('2 days')).toEqual({
      value: 2,
      unit: 'day',
      elapsed: false,
    });
    expect(parseDuration('3w')).toEqual({
      value: 3,
      unit: 'week',
      elapsed: false,
    });
    expect(parseDuration('30 mins')).toEqual({
      value: 30,
      unit: 'minute',
      elapsed: false,
    });
    expect(parseDuration('2ed')).toEqual({
      value: 2,
      unit: 'day',
      elapsed: true,
    });
    expect(parseDuration('2 elapsed days')).toEqual({
      value: 2,
      unit: 'day',
      elapsed: true,
    });
    expect(parseDuration('4', { defaultUnit: 'hour' })).toEqual({
      value: 4,
      unit: 'hour',
      elapsed: false,
    });
  });
  it('rejects unsupported or negative values', () => {
    expect(parseDuration('-2d')).toBeNull();
    expect(parseDuration('two days')).toBeNull();
    expect(parseDuration('2 fortnights')).toBeNull();
  });
  it('uses compact MSP-style fractional precision by default and supports overrides', () => {
    expect(formatDurationValue(56.625, 'day')).toBe('56.6 days');
    expect(formatDurationValue(2.04, 'hour')).toBe('2 hours');
    expect(formatDurationValue(1.04, 'day')).toBe('1 day');
    expect(formatDurationValue(-1.26, 'day')).toBe('-1.3 days');
    expect(
      formatDurationValue(56.625, 'day', { maximumFractionDigits: 2 }),
    ).toBe('56.63 days');
    expect(formatDurationValue(1.49, 'day', { maximumFractionDigits: 0 })).toBe(
      '1 day',
    );
  });
});

describe('localized duration formatting', () => {
  const germanDays = { one: 'Tag', other: 'Tage' };

  it('formats numbers and plural units for the given locale', () => {
    const options = { locale: 'de-DE', unitLabels: { day: germanDays } };
    expect(formatDurationValue(56.625, 'day', options)).toBe('56,6 Tage');
    expect(formatDurationValue(1, 'day', options)).toBe('1 Tag');
    expect(formatDurationValue(1234, 'day', options)).toBe('1.234 Tage');
  });

  it('selects few and many plural forms', () => {
    const unitLabels = {
      day: { one: 'dzień', few: 'dni', many: 'dni', other: 'dnia' },
      hour: { one: 'godzina', few: 'godziny', many: 'godzin', other: 'godziny' },
    };
    const options = { locale: 'pl-PL', unitLabels };
    expect(formatDurationValue(2, 'hour', options)).toBe('2 godziny');
    expect(formatDurationValue(5, 'hour', options)).toBe('5 godzin');
    expect(formatDurationValue(1.5, 'hour', options)).toBe('1,5 godziny');
  });

  it('places a translated elapsed word and falls back to English units', () => {
    expect(
      formatDurationValue(3, 'day', {
        locale: 'fr-FR',
        elapsed: true,
        elapsedLabel: 'écoulés',
        unitLabels: { day: { one: 'jour', other: 'jours' } },
      }),
    ).toBe('3 écoulés jours');
    expect(formatDurationValue(3, 'week', { locale: 'fr-FR' })).toBe(
      '3 weeks',
    );
  });
});
