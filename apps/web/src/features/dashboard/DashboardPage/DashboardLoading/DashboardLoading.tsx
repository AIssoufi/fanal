import { Card } from '@fanal/ui';

import * as layout from '../layout.css';
import {
  ASIDE_BLOCK_IDS,
  ASIDE_TITLE_WIDTH,
  FIGURE_HINT_WIDTH,
  FIGURE_LABEL_WIDTH,
  FIGURE_SKELETON_IDS,
  FIGURE_VALUE_WIDTH,
  POST_SKELETON_WIDTHS,
  POSTS_TITLE_WIDTH,
} from './constants';
import * as styles from './DashboardLoading.css';

/**
 * Skeletons of the dashboard while its first reads have not answered, from the DashboardLoading
 * mockup: four figure cards, a card of five posts, and the column on the right. Hidden from
 * assistive technologies, which hear « Chargement des données… » from the header instead.
 */
export function DashboardLoading() {
  return (
    <>
      <div aria-hidden="true" className={styles.figures}>
        {FIGURE_SKELETON_IDS.map((id) => (
          <div key={id} className={styles.figure}>
            <span className={styles.bone()} style={{ width: FIGURE_LABEL_WIDTH }} />
            <span
              className={styles.bone({ size: 'figure' })}
              style={{ width: FIGURE_VALUE_WIDTH }}
            />
            <span className={styles.bone()} style={{ width: FIGURE_HINT_WIDTH }} />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className={layout.columns}>
        <div className={layout.posts}>
          <Card>
            <span className={styles.bone({ size: 'title' })} style={{ width: POSTS_TITLE_WIDTH }} />
            {POST_SKELETON_WIDTHS.map(({ title, meta }) => (
              <div key={`${title}-${meta}`} className={styles.row}>
                <span className={styles.bone({ size: 'day' })} />
                <div className={styles.rowText}>
                  <span className={styles.bone()} style={{ width: title }} />
                  <span className={styles.bone()} style={{ width: meta }} />
                </div>
                <span className={styles.bone({ size: 'pill' })} />
              </div>
            ))}
          </Card>
        </div>
        <div className={layout.aside}>
          <Card>
            <span className={styles.bone({ size: 'title' })} style={{ width: ASIDE_TITLE_WIDTH }} />
            {ASIDE_BLOCK_IDS.map((id) => (
              <span key={id} className={styles.bone({ size: 'block' })} />
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
