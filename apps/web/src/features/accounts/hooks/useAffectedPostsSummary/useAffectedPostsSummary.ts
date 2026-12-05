import { useQuery } from '@tanstack/react-query';

import { postsQueryOptions } from '../../../../api/posts';
import type { AccountResponse } from '../../../../api/types';
import { useUserTimeZone } from '../../../../hooks/useUserTimeZone/useUserTimeZone';
import { UPCOMING_STATUSES } from '../../constants/posts';
import { affectedFrom, findAffectedPosts, formatAffectedPosts } from '../../utils/affectedPosts';
import { readConnectionState } from '../../utils/expiry';

/** Parameters of {@link useAffectedPostsSummary}. */
export interface UseAffectedPostsSummaryParams {
  /** Account to reconnect; nothing is read without it. */
  account?: AccountResponse;
  /**
   * Whether to read the posts, such as while the Reconnect dialog asks to reconnect.
   *
   * @default true
   */
  enabled?: boolean;
}

/**
 * Tells the posts that an account would not publish once it expires, under « Publications
 * concernées » of the Reconnect dialog: it reads the posts still to go out on its network, keeps
 * those on the account planned after its end, or after now once it expired, and names them on
 * the calendar of the user. A read that fails tells nothing.
 *
 * @param params The account and whether to read.
 * @returns Such as « 2 brouillons prévus sur ce compte, le 17 et le 31 décembre, ne pourront pas
 *   être publiés si la connexion expire. », or `undefined` while it reads, without a post, or
 *   when it does not read.
 */
export function useAffectedPostsSummary({
  account,
  enabled = true,
}: UseAffectedPostsSummaryParams): string | undefined {
  const timeZone = useUserTimeZone();
  const isReading = enabled && account !== undefined;
  const { data } = useQuery({
    ...postsQueryOptions({
      statuses: UPCOMING_STATUSES,
      network: account?.network,
      sort: 'scheduled',
    }),
    enabled: isReading,
  });
  if (!isReading) {
    return undefined;
  }
  const now = new Date();
  const posts = findAffectedPosts({
    posts: data?.items,
    accountId: account.id,
    from: affectedFrom({ account, now }),
  });
  const isExpired = readConnectionState({ account, now, timeZone }).kind === 'expired';
  return formatAffectedPosts({ posts, timeZone, isExpired });
}
