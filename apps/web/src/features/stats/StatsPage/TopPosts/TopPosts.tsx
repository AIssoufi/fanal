import { Card, visuallyHidden } from '@fanal/ui';

import type { TopPostResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { STATS_TEXTS } from '../../constants/texts';
import { formatCount } from '../../utils/figures';
import { formatTopPostDetails, getTopPostName } from '../../utils/posts';
import * as styles from './TopPosts.css';

/** Props of {@link TopPosts}. */
export interface TopPostsProps {
  /** Most engaging posts of the API, the first one first. Without posts, the card says so. */
  posts?: readonly TopPostResponse[];
  /**
   * IANA time zone of the user, which writes the days.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Class added to the card, to place it in the page. */
  className?: string;
}

/**
 * Card of the most engaging posts of the period, from the Stats mockup: each one with its rank,
 * the first one in yellow, its title, its network and day, and its interactions.
 */
export function TopPosts({ posts = [], timeZone = DEFAULT_TIME_ZONE, className }: TopPostsProps) {
  return (
    <Card title={STATS_TEXTS.topPosts} className={className}>
      {posts.length === 0 ? (
        <p className={styles.empty}>{STATS_TEXTS.noTopPost}</p>
      ) : (
        <ol className={styles.list}>
          {posts.map((post, index) => (
            <li key={`${post.post_id}-${post.network}`} className={styles.item}>
              <span aria-hidden="true" className={styles.rankRecipe({ first: index === 0 })}>
                {index + 1}
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{getTopPostName(post)}</span>
                <span className={styles.details}>
                  {formatTopPostDetails({
                    network: post.network,
                    publishedAt: post.published_at,
                    timeZone,
                  })}
                </span>
              </span>
              <span className={styles.value}>
                {formatCount(post.interactions)}
                <span className={visuallyHidden}> {STATS_TEXTS.interactions.toLowerCase()}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
