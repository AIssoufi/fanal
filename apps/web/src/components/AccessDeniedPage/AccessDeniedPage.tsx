import { Banner, Button, buttonRecipe, Icon } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle';
import { useFocusWhen } from '../../hooks/useFocusWhen/useFocusWhen';
import * as styles from './AccessDeniedPage.css';
import { ACCESS_DENIED_DOCUMENT_TITLE, ACCESS_DENIED_TEXTS } from './constants';
import { useAccessRequest } from './hooks/useAccessRequest/useAccessRequest';
import { formatAccessDeniedDescription, formatSentMessage } from './utils';

/** Look of « Voir le calendrier », a link drawn as a secondary button, as in the mockup. */
const SEE_CALENDAR_CLASS_NAME = buttonRecipe({ variant: 'secondary' });

/**
 * Access denied screen of the AccessDenied mockup, in the main area of the app, for a viewer who
 * opens a page that creates posts: a lock, « Vous avez un accès en lecture », what the role of
 * the workspace allows, then « Demander l’accès rédacteur » and « Voir le calendrier ». Once the
 * API took the request, a message names the admin who received it, in place of the buttons, and
 * takes the focus; a failure tells why under them.
 */
export function AccessDeniedPage() {
  useDocumentTitle(ACCESS_DENIED_DOCUMENT_TITLE);
  const workspaceName = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.name,
  );
  const { isSent, adminName, error, isSending, send } = useAccessRequest();
  const sentRef = useFocusWhen<HTMLDivElement>(isSent);

  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <span className={styles.mark} aria-hidden="true">
          <Icon name="lock" />
        </span>
        <h1 className={styles.title}>{ACCESS_DENIED_TEXTS.title}</h1>
        <p className={styles.description}>{formatAccessDeniedDescription(workspaceName)}</p>
        {isSent ? (
          <div ref={sentRef} tabIndex={-1} className={styles.sent}>
            <Banner tone="success" icon="check" message={formatSentMessage(adminName)} />
          </div>
        ) : (
          <div className={styles.actions}>
            <Button variant="primary" disabled={isSending} onClick={send}>
              {ACCESS_DENIED_TEXTS.requestAccess}
            </Button>
            <Link to="/calendrier" className={SEE_CALENDAR_CLASS_NAME}>
              {ACCESS_DENIED_TEXTS.seeCalendar}
            </Link>
          </div>
        )}
        {error !== undefined && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
