import type { LinkTokenSearch } from '../types';

/**
 * Reads the search parameters of a page opened by the link of an e-mail, the password reset or the
 * invitation, keeping only the token of the link, as text: a missing, blank or non-text token,
 * which no link of the API holds, leaves the password reset on the request of a link and the
 * invitation on a link that no longer works.
 *
 * As for the sign-in page, the token is always in the result, `undefined` when refused, since
 * the router merges the result over the parameters of the address.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The token of the link, `undefined` when missing or refused.
 * @example parseLinkTokenSearch({ jeton: 'q3J5mV0s' }) // { jeton: "q3J5mV0s" }
 */
export function parseLinkTokenSearch(search: Record<string, unknown>): LinkTokenSearch {
  const { jeton } = search;
  const isToken = typeof jeton === 'string' && jeton.trim() !== '';
  return { jeton: isToken ? jeton : undefined };
}
