import { createContext } from 'react';

/**
 * Moves the focus to the title of the accounts page, given by `AccountsPage` to the settings of
 * an account over it and read with `useFocusAccountsTitle`; null outside the page.
 */
export const AccountsTitleFocusContext = createContext<(() => void) | null>(null);
