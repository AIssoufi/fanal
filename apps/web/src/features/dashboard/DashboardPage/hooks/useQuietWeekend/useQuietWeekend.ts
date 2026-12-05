import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { calendarQueryOptions } from '../../../../../api/calendar';
import { useHasSession } from '../../../../../hooks/useHasSession/useHasSession';
import { NO_PERIOD, TIP_DAYS } from '../../../constants/dates';
import { getComingDaysPeriod } from '../../../utils/dates';
import { toDashboardPosts } from '../../../utils/posts';
import { findQuietWeekend } from '../../../utils/tip';

/** Parameters of {@link useQuietWeekend}. */
export interface UseQuietWeekendParams {
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Reads the posts of the three weeks to come and finds the first weekend of the next two weeks
 * without a scheduled post, the subject of the tip of the dashboard.
 *
 * @param params The day and the time zone.
 * @returns The Saturday of that weekend, `YYYY-MM-DD`; `undefined` while the API has not answered,
 *   without a session, or when each weekend has a post.
 */
export function useQuietWeekend({ today, timeZone }: UseQuietWeekendParams): string | undefined {
  const hasSession = useHasSession();
  const period = useMemo(
    () => getComingDaysPeriod({ today, days: TIP_DAYS, timeZone }),
    [today, timeZone],
  );
  const { data } = useQuery({
    ...calendarQueryOptions(period ?? NO_PERIOD),
    enabled: hasSession && period !== undefined,
  });
  return useMemo(() => {
    if (!data || !period) {
      return undefined;
    }
    return findQuietWeekend({ posts: toDashboardPosts({ posts: data.items, timeZone }), today });
  }, [data, period, timeZone, today]);
}
