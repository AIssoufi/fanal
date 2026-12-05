import type { AccountResponse, Network } from '../../../api/types';
import { SIGNATURE_SEPARATOR, TRAILING_BLANKS_PATTERN } from '../constants/signature';
import type { NetworkSignatures } from '../types';
import { countCharacters } from './characterCount';

/** Parameters of {@link signText}. */
export interface SignTextParams {
  /** Text of the post. */
  text: string;
  /** Signature of the account; empty or blank adds nothing. */
  signature?: string;
}

/**
 * Gives the text of a post as it goes out on an account, as the API sends it: without the spaces
 * and line breaks at its end, then a blank line and the signature of the account.
 *
 * @param params The text and the signature.
 * @returns The signed text, or the text as it is without a signature.
 * @example signText({ text: 'Live jeudi.\n', signature: 'Maison Lumen' })
 * // 'Live jeudi.\n\nMaison Lumen'
 */
export function signText({ text, signature = '' }: SignTextParams): string {
  if (signature.trim() === '') {
    return text;
  }
  return `${text.replace(TRAILING_BLANKS_PATTERN, '')}${SIGNATURE_SEPARATOR}${signature}`;
}

/**
 * Reads the signature of an account, which a bad answer of the API may lack.
 *
 * @param account Account of the post, if any.
 * @returns Its signature, or an empty one.
 */
export function getAccountSignature(account?: AccountResponse): string {
  const settings: unknown = account?.settings;
  const isObject = typeof settings === 'object' && settings !== null;
  const signature = isObject && 'signature' in settings ? settings.signature : undefined;
  return typeof signature === 'string' ? signature : '';
}

/**
 * Groups the signatures of the chosen accounts by network, leaving out the blank ones.
 *
 * @param accounts The chosen accounts.
 * @returns The signatures of each network that has some.
 * @example getNetworkSignatures([facebook]) // { facebook: ['Maison Lumen, atelier …'] }
 */
export function getNetworkSignatures(accounts: readonly AccountResponse[]): NetworkSignatures {
  const signatures: Partial<Record<Network, string[]>> = {};
  for (const account of accounts) {
    const signature = getAccountSignature(account);
    if (signature.trim() !== '') {
      signatures[account.network] = [...(signatures[account.network] ?? []), signature];
    }
  }
  return signatures;
}

/** Parameters of {@link countSignedCharacters}. */
export interface CountSignedCharactersParams {
  /** Text of the post. */
  text: string;
  /** Network the text goes out on. */
  network: Network;
  /** Signatures of the chosen accounts, by network; none by default. */
  signatures?: NetworkSignatures;
}

/**
 * Counts the characters of a text on a network with the signature of its accounts, as the API
 * checks it: on a network of several accounts, the longest signed text counts.
 *
 * @param params The text, the network and the signatures.
 * @returns The number of characters of the longest text that goes out on the network.
 * @example countSignedCharacters({ text: 'Live', network: 'x', signatures: { x: ['Lumen'] } })
 * // 11
 */
export function countSignedCharacters({
  text,
  network,
  signatures = {},
}: CountSignedCharactersParams): number {
  const networkSignatures = signatures[network] ?? [];
  return Math.max(
    ...[...networkSignatures, ''].map((signature) =>
      countCharacters({ text: signText({ text, signature }), network }),
    ),
  );
}
