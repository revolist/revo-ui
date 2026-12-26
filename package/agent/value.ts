import type { AgentValue } from './index';

function invalidValue(): never {
  throw new TypeError('Expected a JSON-compatible Revo UI agent value.');
}

/** Detach data at the agent boundary without dropping non-JSON values. */
export function copyAgentValue<T extends AgentValue>(value: T): T {
  return copyValue(value, new Map()) as T;
}

function copyValue(
  value: unknown,
  copies: Map<object, AgentValue | undefined>,
): AgentValue {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  ) {
    return value;
  }
  if (typeof value !== 'object') {
    return invalidValue();
  }
  if (copies.has(value)) {
    // An unfinished copy is an ancestor (a JSON-incompatible cycle).
    return copies.get(value) ?? invalidValue();
  }

  const array = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  // Accept ordinary records from another realm as well as null-prototype records.
  if (
    !array &&
    prototype !== null &&
    Object.getPrototypeOf(prototype) !== null
  ) {
    return invalidValue();
  }
  if (
    Object.getOwnPropertySymbols(value).some((key) =>
      Object.prototype.propertyIsEnumerable.call(value, key),
    )
  ) {
    return invalidValue();
  }

  copies.set(value, undefined);
  const entries = Object.entries(value);
  if (
    array &&
    (entries.length !== value.length ||
      entries.some(([key], index) => key !== String(index)))
  ) {
    // JSON cannot preserve holes or extra enumerable properties on arrays.
    return invalidValue();
  }
  const copy = array
    ? entries.map(([, item]) => copyValue(item, copies))
    : Object.fromEntries(
        entries.map(([key, item]) => [key, copyValue(item, copies)]),
      );
  copies.set(value, copy);
  return copy;
}
