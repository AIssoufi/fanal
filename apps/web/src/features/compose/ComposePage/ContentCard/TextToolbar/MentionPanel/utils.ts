import type { MentionResponse } from '../../../../../../api/types';
import { networkNameOf } from '../../../../../accounts/utils/networks';
import { MENTION_META_SEPARATOR } from './constants';

/**
 * Names the handle and the network of an account to mention, under its name (Main mockup).
 *
 * @param account Account of the directory.
 * @returns Such as « @villedelyon · X », the handle alone for an unknown network, or empty
 *   without an account.
 * @example formatMentionMeta({ name: 'Ville de Lyon', handle: '@villedelyon', network: 'x' })
 */
export function formatMentionMeta(account?: Pick<MentionResponse, 'handle' | 'network'>): string {
  if (!account) {
    return '';
  }
  return [account.handle, networkNameOf(account.network)]
    .filter(Boolean)
    .join(MENTION_META_SEPARATOR);
}
