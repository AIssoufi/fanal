import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { statsQueryOptions } from '../../../api/stats';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { parseStatsSearch, toStatsPeriod, toStatsSearch } from '../../../router/utils/stats';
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
 * The period lives in the address, `?periode=7j`, `30j` or `90j`, 30 days without it: a picked
 * period stays on a reload or a shared link, and replaces the address without a new step of the
 * history. The route loads the period of the address before the page shows. A read that fails on
 * a server error shows the server error page, whose "Réessayer" reads the figures again; while
 * the session expired dialog is open, the page waits without figures, then reads them once the
 * user signs in again.
 */
export function StatsPage() {
  useDocumentTitle(PAGES.stats.documentTitle);
  // The router keeps a parameter that its validation leaves out, so the period is checked again.
  const period = toStatsPeriod(parseStatsSearch(useSearch({ from: '/app/statistiques' })));
  const navigate = useNavigate();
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
      <StatsHeader
        period={period}
        onPeriodChange={(next) => {
          void navigate({ to: '/statistiques', search: toStatsSearch(next), replace: true });
        }}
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
