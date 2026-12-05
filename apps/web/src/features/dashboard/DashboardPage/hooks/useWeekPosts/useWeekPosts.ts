import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { calendarQueryOptions } from '../../../../../api/calendar';
import { useHasSession } from '../../../../../hooks/useHasSession/useHasSession';
import { NO_PERIOD } from '../../../constants/dates';
import type { DashboardPost } from '../../../types';
import { getWeekPeriod } from '../../../utils/dates';
import { toDashboardPosts } from '../../../utils/posts';

/** Parameters of {@link useWeekPosts}. */
export interface UseWeekPostsParams {
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Reads the posts planned in the week ahead, from today, whatever their state, as the calendar
 * lists them: the earliest first.
 *
 * @param params The day and the time zone.
 * @returns The posts on the clock of the user once the API answered, `undefined` until then,
 *   without a session or for a day or a time zone that gives no week.
 */
export function useWeekPosts({ today, timeZone }: UseWeekPostsParams): DashboardPost[] | undefined {
  const hasSession = useHasSession();
  const period = useMemo(() => getWeekPeriod({ today, timeZone }), [today, timeZone]);
  const { data } = useQuery({
    ...calendarQueryOptions(period ?? NO_PERIOD),
    enabled: hasSession && period !== undefined,
  });
  return useMemo(
    () => (data && period ? toDashboardPosts({ posts: data.items, timeZone }) : undefined),
    [data, period, timeZone],
  );
}
