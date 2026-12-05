import { useContext } from 'react';

import { AccountsTitleFocusContext } from '../../AccountsPage/context';

/** Outside the accounts page: there is no title to focus, and nothing breaks. */
function focusNothing(): void {
  // Nothing to focus.
}

/**
 * Gives the settings of an account how to move the focus to the title of the accounts page
 * below them, once the card that opened them is gone, such as after a disconnection. The focus
 * moves once the page rendered again. Outside the page, it does nothing.
 *
 * @returns The function that asks for the focus.
 */
export function useFocusAccountsTitle(): () => void {
  return useContext(AccountsTitleFocusContext) ?? focusNothing;
}
