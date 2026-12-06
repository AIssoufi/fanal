import { NEW_TAB_HINT } from './constants';

/**
 * Name of a link that opens a new tab: its text, then the hint « (nouvel onglet) ».
 *
 * @param text Visible text of the link; a blank one leaves the hint alone.
 * @returns The name of the link.
 * @example
 * getNewTabLinkName('conditions d’utilisation'); // 'conditions d’utilisation (nouvel onglet)'
 */
export function getNewTabLinkName(text: string | undefined): string {
  const visibleText = text?.trim() ?? '';
  return visibleText === '' ? NEW_TAB_HINT : `${visibleText} ${NEW_TAB_HINT}`;
}
