import type { ListOption } from './navigation';

/** Keys typed closer together than this search for one longer text. */
const PAUSE_MS = 700;

/** Whether a key types a character instead of running a shortcut. */
export function isCharacterKey(event: KeyboardEvent): boolean {
  return (
    event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
  );
}

/**
 * Creates the search behind typing in a list without a text field. It returns
 * the option whose label starts with the typed text, the current one without a
 * match, or undefined when the key is not part of a search.
 */
export function createTypeahead(now: () => number = Date.now) {
  let text = '';
  let typedAt = -Infinity;

  return <Option extends ListOption>(
    event: KeyboardEvent,
    options: readonly Option[],
    current: number,
    labelOf: (option: Option) => string,
  ): number | undefined => {
    const previous = now() - typedAt < PAUSE_MS ? text : '';
    // A space continues a search; on its own it chooses the option.
    if (!isCharacterKey(event) || (event.key === ' ' && !previous)) {
      return undefined;
    }
    text = previous + event.key.toLocaleLowerCase();
    typedAt = now();

    const find = (query: string, start: number) => {
      for (let step = 0; step < options.length; step++) {
        const index = (start + step) % options.length;
        const label = labelOf(options[index]).trim().toLocaleLowerCase();
        if (!options[index].disabled && label.startsWith(query)) {
          return index;
        }
      }
      return -1;
    };
    // A longer text may still match the current option; a new one moves on.
    const match = find(text, previous ? Math.max(current, 0) : current + 1);
    if (match >= 0) {
      return match;
    }
    // Repeating one letter steps through the options that start with it.
    const repeated = [...text].every((character) => character === text[0]);
    const next = repeated ? find(text[0], current + 1) : -1;
    return next >= 0 ? next : current;
  };
}
