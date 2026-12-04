import type { Network } from '../../../api/types';
import { LINK_PATTERN, X_LINK_LENGTH } from '../constants/networks';

/** Parameters of {@link countCharacters}. */
export interface CountCharactersParams {
  /** Text of the post. */
  text: string;
  /** Network the text goes out on. */
  network: Network;
}

/**
 * Counts the characters of a text as a network does, and as the API checks it: one per code
 * point, so an emoji made of two counts 2; on X, each `http(s)` link counts 23, whatever its
 * length.
 *
 * @param params The text and the network.
 * @returns The number of characters, 0 for an empty text.
 * @example countCharacters({ text: 'Voir https://maisonlumen.fr/suspensions', network: 'x' }) // 28
 */
export function countCharacters({ text, network }: CountCharactersParams): number {
  const counted = network === 'x' ? text.replace(LINK_PATTERN, '') : text;
  const links = network === 'x' ? (text.match(LINK_PATTERN)?.length ?? 0) : 0;
  return Array.from(counted).length + links * X_LINK_LENGTH;
}
