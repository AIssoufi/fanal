import { getOverLimitSentence, NETWORKS } from '@fanal/ui';

import type { Network } from '../../../api/types';
import { NETWORK_NOTES } from '../constants/texts';
import { countCharacters } from './characterCount';

/** Parameters of {@link getNetworkNote}. */
export interface GetNetworkNoteParams {
  /** Network of the preview. */
  network: Network;
  /** Text of the post, which X counts against its limit. */
  body: string;
}

/**
 * Gives the note under the post of a network in the full preview, from the FullPreview mockup:
 * how Facebook and LinkedIn cut a long text, and whether the text fits the limit of X.
 *
 * @param params The network and the text of the post.
 * @returns The note, the over-limit sentence for a text too long for X, or `undefined` for a
 *   network that the mockup gives none (YouTube, TikTok).
 * @example getNetworkNote({ network: 'x', body: 'Bonjour' }) // "Le texte tient dans la limite de X."
 */
export function getNetworkNote({ network, body }: GetNetworkNoteParams): string | undefined {
  if (network === 'facebook') {
    return NETWORK_NOTES.facebook;
  }
  if (network === 'linkedin') {
    return NETWORK_NOTES.linkedin;
  }
  if (network !== 'x') {
    return undefined;
  }
  const overLimitSentence = getOverLimitSentence({
    count: countCharacters({ text: body, network }),
    limit: NETWORKS.x.characterLimit,
    network,
  });
  return overLimitSentence ?? NETWORK_NOTES.xFits;
}
