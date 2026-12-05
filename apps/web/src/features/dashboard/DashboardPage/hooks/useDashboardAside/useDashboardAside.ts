import { useQuery } from '@tanstack/react-query';

import { accountsQueryOptions } from '../../../../../api/accounts';
import { pendingPostsQueryOptions } from '../../../../../api/reviews';
import type { AccountResponse, PostResponse } from '../../../../../api/types';
import { useCanReviewPosts } from '../../../../../hooks/useCanReviewPosts/useCanReviewPosts';
import { useHasSession } from '../../../../../hooks/useHasSession/useHasSession';
import { hasTikTokAccount } from '../../../utils/accounts';
import { formatTip } from '../../../utils/tip';
import { useQuietWeekend } from '../useQuietWeekend/useQuietWeekend';

/** Parameters of {@link useDashboardAside}. */
export interface UseDashboardAsideParams {
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/** What the column on the right of the dashboard shows, each part once the API answered. */
export interface DashboardAside {
  /** Posts that wait for a review, for an admin only; `undefined` for another member. */
  pendingPosts: PostResponse[] | undefined;
  /** Accounts of the workspace. */
  accounts: AccountResponse[] | undefined;
  /** The tip about the next weekend without a post; empty without one. */
  tip: string;
}

/**
 * Reads what the column on the right of the dashboard shows: the posts to review, for an admin,
 * as `/validation` lists them, the accounts, which the figures read too, and the tip about the
 * next weekend without a scheduled post.
 *
 * @param params The day and the time zone.
 * @returns The posts to review, the accounts and the tip.
 */
export function useDashboardAside({ today, timeZone }: UseDashboardAsideParams): DashboardAside {
  const hasSession = useHasSession();
  const canReview = useCanReviewPosts();
  const pending = useQuery({ ...pendingPostsQueryOptions(), enabled: hasSession && canReview });
  const accounts = useQuery({ ...accountsQueryOptions(), enabled: hasSession });
  const saturday = useQuietWeekend({ today, timeZone });
  const accountList = accounts.data?.items;
  const canAdvise = saturday !== undefined && accountList !== undefined;
  return {
    pendingPosts: canReview ? pending.data?.items : undefined,
    accounts: accountList,
    tip: canAdvise ? formatTip({ saturday, hasTikTok: hasTikTokAccount(accountList) }) : '',
  };
}
