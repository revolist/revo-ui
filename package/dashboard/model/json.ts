import type { DashboardJson } from './types';

export function record(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function string(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function integer(value: unknown, min = 0): value is number {
  return (
    typeof value === 'number' && Number.isSafeInteger(value) && value >= min
  );
}

function safeKey(key: string) {
  return key !== '__proto__' && key !== 'constructor' && key !== 'prototype';
}

function copyArray(value: unknown[], depth: number) {
  const keys = Object.keys(value);
  if (keys.length !== value.length) {
    throw new TypeError('Expected a dense dashboard array');
  }
  const items = Object.getOwnPropertyDescriptors(value);
  return Object.freeze(
    keys.map((key, index) => {
      if (key !== String(index) || !('value' in items[key])) {
        throw new TypeError('Invalid dashboard array item');
      }
      return copyJson(items[key].value, depth + 1);
    }),
  );
}

function copyRecord(value: Record<string, unknown>, depth: number) {
  const result: Record<string, DashboardJson> = {};
  for (const [key, property] of Object.entries(
    Object.getOwnPropertyDescriptors(value),
  )) {
    if (!safeKey(key) || !('value' in property)) {
      throw new TypeError('Invalid dashboard property');
    }
    if (property.enumerable && property.value !== undefined) {
      result[key] = copyJson(property.value, depth + 1);
    }
  }
  return Object.freeze(result);
}

/** Clone and freeze a serializable input without invoking accessors or toJSON. */
export function copyJson(value: unknown, depth = 0): DashboardJson {
  if (value === null) {
    return null;
  }
  if (
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  ) {
    return value;
  }
  if (depth >= 48) {
    throw new RangeError('Dashboard data is nested too deeply');
  }
  if (Array.isArray(value)) {
    return copyArray(value, depth);
  }
  if (!record(value)) {
    throw new TypeError('Expected serializable dashboard data');
  }
  return copyRecord(value, depth);
}
