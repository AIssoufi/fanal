import { Button } from '@fanal/ui';

import { DASHBOARD_TEXTS } from '../../constants/texts';
import { SPINNER_PATH, SPINNER_STROKE_WIDTH, SPINNER_VIEW_BOX } from './constants';
import * as styles from './LoadingStatus.css';

/** Props of {@link LoadingStatus}. */
export interface LoadingStatusProps {
  /** Whether the loading lasted too long, which offers « Réessayer » instead of the mark. */
  isSlow?: boolean;
  /** Called by « Réessayer ». */
  onRetry?: () => void;
}

/**
 * « Chargement des données… » of the DashboardLoading mockup, after a turning mark, in a status
 * that assistive technologies read. Once the loading is slow, the status says so and « Réessayer »
 * follows it.
 */
export function LoadingStatus({ isSlow = false, onRetry }: LoadingStatusProps) {
  return (
    <div className={styles.status}>
      <span role="status" className={styles.text}>
        {!isSlow && (
          <svg
            aria-hidden="true"
            className={styles.spinner}
            viewBox={SPINNER_VIEW_BOX}
            fill="none"
            stroke="currentColor"
            strokeWidth={SPINNER_STROKE_WIDTH}
            strokeLinecap="round"
          >
            <path d={SPINNER_PATH} />
          </svg>
        )}
        {isSlow ? DASHBOARD_TEXTS.slowLoading : DASHBOARD_TEXTS.loading}
      </span>
      {isSlow && (
        <Button
          onClick={() => {
            onRetry?.();
          }}
        >
          {DASHBOARD_TEXTS.retry}
        </Button>
      )}
    </div>
  );
}
