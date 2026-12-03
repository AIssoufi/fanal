import { buttonRecipe } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../router/constants';
import { ErrorLayout } from '../ErrorLayout/ErrorLayout';
import * as styles from './NotFoundPage.css';
import { SignalIllustration } from './SignalIllustration/SignalIllustration';

/**
 * Page of an unknown address, from the NotFound mockup: a "404" with a signal that reaches
 * nothing, what may have happened, and links back to the dashboard and the calendar. It needs
 * the router, for its links.
 */
export function NotFoundPage() {
  useDocumentTitle(PAGES.notFound.documentTitle);

  return (
    <ErrorLayout>
      <div className={styles.content}>
        <div className={styles.illustration} aria-hidden="true">
          <span className={styles.errorCode}>404</span>
          <SignalIllustration />
        </div>
        <h1 className={styles.title}>{PAGES.notFound.title}</h1>
        <p className={styles.description}>
          L’adresse est peut-être mal saisie, ou la publication a été supprimée par un membre de
          l’équipe.
        </p>
        <div className={styles.actions}>
          <Link to="/" className={buttonRecipe({ variant: 'primary' })}>
            Retour au tableau de bord
          </Link>
          <Link to="/calendrier" className={buttonRecipe({ variant: 'secondary' })}>
            Ouvrir le calendrier
          </Link>
        </div>
      </div>
    </ErrorLayout>
  );
}
