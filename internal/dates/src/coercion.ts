/** Converts supported scalars to a valid Date; cloning can be disabled for read-only hot paths. */
export function coerceValidDate(
  value: unknown,
  cloneDate = true,
): Date | undefined {
  if (
    !(value instanceof Date) &&
    typeof value !== 'string' &&
    typeof value !== 'number'
  ) {
    return;
  }
  try {
    let date: Date;
    if (value instanceof Date) {
      date = cloneDate ? new Date(value.getTime()) : value;
    } else {
      date = new Date(value);
    }
    return Number.isNaN(date.getTime()) ? undefined : date;
  } catch {
    return;
  }
}
