import type { ListOption } from './navigation';

/**
 * One row of a list control. Controls map their own data to a flat array of
 * rows; keys, type-ahead and the shared view work on rows and their indexes.
 */
export interface ListRow<T> extends ListOption {
  /** Stable identity across renders, such as the option value or node ID. */
  readonly key: string;
  readonly data: T;
  readonly selected?: boolean;
  /** Tree depth, starting at 1. */
  readonly level?: number;
  /** Whether a tree branch is open; undefined for rows without children. */
  readonly expanded?: boolean;
  /** Rows among the row's siblings; the whole list when omitted. */
  readonly setSize?: number;
  /** 1-based position among those siblings. */
  readonly posInSet?: number;
  /** Rows with the same group are shown together under its name. */
  readonly group?: string;
}

/**
 * The row a list starts from: the remembered one, else the selected one, else
 * the first enabled one. Disabled rows are skipped; -1 when none is enabled.
 */
export function activeRowIndex(
  rows: readonly ListRow<unknown>[],
  rememberedKey: string | undefined,
): number {
  const usable = (index: number) => index >= 0 && !rows[index].disabled;
  const remembered = rows.findIndex((row) => row.key === rememberedKey);
  if (usable(remembered)) {
    return remembered;
  }
  const selected = rows.findIndex((row) => row.selected);
  if (usable(selected)) {
    return selected;
  }
  return rows.findIndex((row) => !row.disabled);
}
