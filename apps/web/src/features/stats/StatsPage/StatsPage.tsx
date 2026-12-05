import { SegmentedControl } from '@fanal/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { statsQueryOptions } from '../../../api/stats';
import type { StatsPeriod } from '../../../api/types';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { DEFAULT_STATS_PERIOD, STATS_PERIODS } from '../constants/periods';
import { STATS_TEXTS } from '../constants/texts';
import { getStatsPeriodOption } from '../utils/periods';
import { InteractionsChart } from './InteractionsChart/InteractionsChart';
import { KeyFigures } from './KeyFigures/KeyFigures';
import { NetworkTable } from './NetworkTable/NetworkTable';
import * as styles from './StatsPage.css';
import { TopPosts } from './TopPosts/TopPosts';

/**
 * Stats screen, from the Stats mockup: over 7 days, 30 days or 3 months, the key figures, the
 * interactions bar by bar, the most engaging posts and the figures of each network. Another
 * period keeps the figures on screen, dimmed, until the API answers. Every member reads them.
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
      <PageHeader
        eyebrow={`${STATS_TEXTS.demoData}${STATS_TEXTS.separator}${option.longLabel}`}
        title={PAGES.stats.title}
        actions={
          <SegmentedControl
            label={STATS_TEXTS.periods}
            options={STATS_PERIODS}
            value={period}
            onChange={setPeriod}
          />
        }
      />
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
            <TopPosts posts={data.top_posts} timeZone={timeZone} className={styles.topPosts} />
          </div>
          <NetworkTable rows={data.networks} />
        </div>
      )}
    </div>
  );
}
