import { isCharacterKey } from './typeahead';

/**
 * What a key does to a closed list: open it, or open it and then move to an
 * option. Lists with a search field leave the second kind to that field.
 */
export function opensOptionList(
  event: KeyboardEvent,
  hasSearch: boolean,
): 'open' | 'move' | undefined {
  if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
    return 'open';
  }
  const moves =
    event.key === 'Home' || event.key === 'End' || isCharacterKey(event);
  return moves && !hasSearch ? 'move' : undefined;
}
