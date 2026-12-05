import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { accountsQueryOptions } from '../../../../../api/accounts';
import { calendarQueryOptions } from '../../../../../api/calendar';
import { draftsQueryOptions } from '../../../../../api/posts';
import type { FigureCard } from '../../../../../components/FigureCards/types';
import { useHasSession } from '../../../../../hooks/useHasSession/useHasSession';
import {
  countAccounts,
  countDrafts,
  countPublished,
  countScheduledPosts,
} from '../../../utils/counts';
import { formatMonthName, getDashboardPeriods } from '../../../utils/dates';
import { buildDashboardFigures } from '../../../utils/figures';

/** Period of a query that cannot run, for a day or a time zone that gives no month. */
const NO_PERIOD = { from: '', to: '' };

/** Parameters of {@link useDashboardFigures}. */
export interface UseDashboardFiguresParams {
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Current time, which tells the accounts to reconnect soon. */
  now: Date;
}

/**
 * Reads what the key figures of the dashboard count, from the routes that the other screens
 * read: the calendar of the current month and of the previous one, the drafts and the accounts.
 * The drafts share their cache with the count of the sidebar.
 *
 * @param params The day, the time zone and the time.
 * @returns The four figures once every read answered, `undefined` until then or without a
 *   session.
 */
export function useDashboardFigures({
  today,
  timeZone,
  now,
}: UseDashboardFiguresParams): FigureCard[] | undefined {
  const hasSession = useHasSession();
  const periods = useMemo(() => getDashboardPeriods({ today, timeZone }), [today, timeZone]);
  const canRead = hasSession && periods !== undefined;
  const month = useQuery({
    ...calendarQueryOptions(periods?.month ?? NO_PERIOD),
    enabled: canRead,
  });
  const previousMonth = useQuery({
    ...calendarQueryOptions(periods?.previousMonth ?? NO_PERIOD),
    enabled: canRead,
  });
  const drafts = useQuery({ ...draftsQueryOptions(), enabled: hasSession });
  const accounts = useQuery({ ...accountsQueryOptions(), enabled: hasSession });

  const isMissingData = !month.data || !previousMonth.data || !drafts.data || !accounts.data;
  if (!periods || isMissingData) {
    return undefined;
  }
  return buildDashboardFigures({
    month: formatMonthName(today),
    previousMonth: formatMonthName(periods.previousMonthDay),
    scheduled: countScheduledPosts({ posts: month.data.items, today, timeZone }),
    drafts: countDrafts(drafts.data.items),
    published: countPublished(previousMonth.data.items),
    accounts: countAccounts({ accounts: accounts.data.items, now, timeZone }),
  });
}
