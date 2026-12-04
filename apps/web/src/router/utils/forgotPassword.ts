import type { ForgotPasswordSearch } from '../types';

/**
 * Reads the search parameters of the password reset page from the address, keeping only the
 * token of the link, as text: a missing, blank or non-text token, which no link of the API holds,
 * leaves the page on the request of a link.
 *
 * As for the sign-in page, the token is always in the result, `undefined` when refused, since
 * the router merges the result over the parameters of the address.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The token of the link, `undefined` when missing or refused.
 * @example parseForgotPasswordSearch({ jeton: 'q3J5mV0s' }) // { jeton: "q3J5mV0s" }
 */
export function parseForgotPasswordSearch(search: Record<string, unknown>): ForgotPasswordSearch {
  const { jeton } = search;
  const isToken = typeof jeton === 'string' && jeton.trim() !== '';
  return { jeton: isToken ? jeton : undefined };
}
