import { createContext } from 'preact';

/** Internal: a draft-owning field may allow its editor to dismiss its list. */
export const DropdownOwnerDismissalContext = createContext(false);
