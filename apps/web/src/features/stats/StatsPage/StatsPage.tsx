import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { statsQueryOptions } from '../../../api/stats';
import type { StatsPeriod } from '../../../api/types';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { DEFAULT_STATS_PERIOD } from '../constants/periods';
import { getStatsPeriodOption } from '../utils/periods';
import { InteractionsChart } from './InteractionsChart/InteractionsChart';
import { KeyFigures } from './KeyFigures/KeyFigures';
import { NetworkList } from './NetworkList/NetworkList';
import { NetworkTable } from './NetworkTable/NetworkTable';
import { StatsHeader } from './StatsHeader/StatsHeader';
import * as styles from './StatsPage.css';
import { TopPosts } from './TopPosts/TopPosts';

/**
 * Stats screen, from the Stats mockup: over 7 days, 30 days or 3 months, the key figures, the
 * interactions bar by bar, the most engaging posts and the figures of each network. Another
 * period keeps the figures on screen, dimmed, until the API answers. Every member reads them.
 * On a phone, the layout of the MobileStats mockup: smaller figures, a smaller chart, no most
 * engaging posts, and a list of the networks in place of the table.
 *
 * The route loads the 30 days before the page shows. A read that fails on a server error shows
 * the server error page, whose "Réessayer" reads the figures again; while the session expired
 * dialog is open, the page waits without figures, then reads them once the user signs in again.
 */
export function StatsPage() {
  useDocumentTitle(PAGES.stats.documentTitle);
  const [period, setPeriod] = useState<StatsPeriod>(DEFAULT_STATS_PERIOD);
  const hasSession = useHasSession();
  const { data, isPlaceholderData } = useQuery({
    ...statsQueryOptions(period),
    placeholderData: keepPreviousData,
    enabled: hasSession,
  });
  const timeZone = useUserTimeZone();
  const option = getStatsPeriodOption(period);

  return (
    <div className={styles.page}>
      <StatsHeader period={period} onPeriodChange={setPeriod} />
      {data && (
        <div className={styles.figures} aria-busy={isPlaceholderData}>
          <KeyFigures
            posts={data.posts}
            accounts={data.accounts}
            impressions={data.impressions}
            interactions={data.interactions}
          />
          <div className={styles.row}>
            <InteractionsChart
              bars={data.chart}
              granularity={data.granularity}
              period={option}
              className={styles.chart}
            />
            <div className={styles.topPosts}>
              <TopPosts posts={data.top_posts} timeZone={timeZone} />
            </div>
          </div>
          <div className={styles.networkTable}>
            <NetworkTable rows={data.networks} />
          </div>
          <div className={styles.networkList}>
            <NetworkList rows={data.networks} />
          </div>
        </div>
      )}
    </div>
  );
}
