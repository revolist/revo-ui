/** Computes the next controlled selection without mutating the caller's state. */
export function nextSelection<Option>(
  selected: readonly Option[],
  option: Option & { readonly disabled?: boolean },
  {
    multiple = false,
    equals = Object.is,
  }: {
    multiple?: boolean;
    equals?: (left: Option, right: Option) => boolean;
  } = {},
): readonly Option[] {
  if (option.disabled) {
    return selected;
  }
  if (!multiple) {
    return [option];
  }
  const remaining = selected.filter((item) => !equals(item, option));
  return remaining.length === selected.length
    ? [...selected, option]
    : remaining;
}
