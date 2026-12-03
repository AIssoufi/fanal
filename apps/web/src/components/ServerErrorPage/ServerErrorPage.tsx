import { Button, Icon } from '@fanal/ui';

import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle';
import { ErrorLayout } from '../ErrorLayout/ErrorLayout';
import { SAFE_DATA_NOTES } from './constants';
import { useAutoRetry } from './hooks/useAutoRetry/useAutoRetry';
import * as styles from './ServerErrorPage.css';
import { getRetryStatusText, getSupportReferenceText } from './utils';

/** Props of {@link ServerErrorPage}. */
export interface ServerErrorPageProps {
  /**
   * Tries that failed since the page showed. From the first one, the page says so and tries
   * again by itself 30 seconds later.
   * @default 0
   */
  failedAttempts?: number;
  /** Reference of the error, such as "7F3A-21C9". The support line is left out without it. */
  reference?: string;
  /** When the error happened, written after the reference. */
  occurredAt?: Date;
  /** Tries again, from the "Réessayer" button or by itself after a failed try. */
  onRetry?: () => void;
}

/**
 * Page shown when Fanal does not answer or an error breaks a page, from the ServerError mockup:
 * the outage, what stays safe, the outcome of the tries and the reference of the error for the
 * support. It does not need the router, so it shows even when the router fails.
 */
export function ServerErrorPage({
  failedAttempts = 0,
  reference,
  occurredAt,
  onRetry,
}: ServerErrorPageProps) {
  useDocumentTitle('Fanal, service indisponible');
  useAutoRetry({ failedAttempts, onRetry });

  const supportReference = getSupportReferenceText({ reference, occurredAt });

  return (
    <ErrorLayout isServiceDown>
      <div className={styles.content}>
        <span className={styles.pill}>
          <span className={styles.pillDot} aria-hidden="true" />
          Service indisponible
        </span>
        <h1 className={styles.title}>Fanal ne répond pas pour le moment</h1>
        <p className={styles.description}>
          Le problème vient de notre côté, pas de votre connexion. Vos publications programmées sont
          conservées et partiront dès le retour du service.
        </p>
        <ul className={styles.safeNotes}>
          {SAFE_DATA_NOTES.map((note) => (
            <li key={note} className={styles.safeNote}>
              <Icon name="check" className={styles.safeNoteIcon} />
              {note}
            </li>
          ))}
        </ul>
        <div role="status" className={styles.retryStatus}>
          {getRetryStatusText(failedAttempts)}
        </div>
        <div>
          <Button variant="primary" onClick={() => onRetry?.()}>
            Réessayer
          </Button>
        </div>
        {supportReference !== '' && <p className={styles.supportReference}>{supportReference}</p>}
      </div>
    </ErrorLayout>
  );
}
