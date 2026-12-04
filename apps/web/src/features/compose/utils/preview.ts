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
  /** Messages of the thread, the text included; X tells a thread of two or more. */
  messageCount?: number;
}

/**
 * Gives the note under the post of a network in the full preview, from the FullPreview mockup:
 * how Facebook and LinkedIn cut a long text, and whether the text fits the limit of X, then
 * that its thread goes out right after.
 *
 * @param params The network and the text of the post.
 * @returns The note, the over-limit sentence for a text too long for X, or `undefined` for a
 *   network that the mockup gives none (YouTube, TikTok).
 * @example getNetworkNote({ network: 'x', body: 'Bonjour' }) // "Le texte tient dans la limite de X."
 */
export function getNetworkNote({
  network,
  body,
  messageCount = 1,
}: GetNetworkNoteParams): string | undefined {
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
  if (overLimitSentence) {
    return overLimitSentence;
  }
  const isThread = Number.isInteger(messageCount) && messageCount > 1;
  if (!isThread) {
    return NETWORK_NOTES.xFits;
  }
  const threadSentence = `${NETWORK_NOTES.xThreadStart} ${String(messageCount)} ${NETWORK_NOTES.xThreadEnd}`;
  return `${NETWORK_NOTES.xFits} ${threadSentence}`;
}
