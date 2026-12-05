import { Button, buttonRecipe, Callout, Dialog, Icon } from '@fanal/ui';
import { Link, useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';
import { useStore } from 'zustand';

import { sessionStore } from '../../../api/session/store';
import { isDemoSession } from '../../../api/session/utils';
import { DEMO_ERROR_CALLOUTS, DEMO_OPENING_LABEL } from '../constants/demo';
import { AFTER_LOGIN_PATH, AFTER_LOGOUT_PATH } from '../constants/forms';
import { useDemoSession } from '../hooks/useDemoSession/useDemoSession';
import { DEMO_RESET_TEXTS } from './constants';
import { phoneSheet } from '../../../styles/dialogs.css';
import * as styles from './DemoResetDialog.css';

/** Class of « Aller à la connexion »: a link drawn as the secondary button of the kit. */
const GO_TO_LOGIN_CLASS_NAME = `${buttonRecipe({ variant: 'secondary' })} ${styles.goToLogin}`;

/** Forgets the expired demo session, before the sign-in page opens. */
function forgetExpiredSession(): void {
  sessionStore.getState().closeSession();
}

/**
 * Dialog « La démo a été remise à zéro », from the DemoAccess and MobileDemo mockups: it opens
 * over the page in place of the session expired dialog when the API refuses to renew a session of
 * Visiteur Démo, which the reset of each night closes. Its title takes the focus. « Rouvrir la
 * démo » opens a new demo session (`POST /auth/demo`) and the dashboard; a failure shows its
 * reason under the text, as on the sign-in page. « Aller à la connexion » forgets the session and
 * opens the sign-in page. On a phone, it rises from the bottom of the screen.
 *
 * It follows the session store, and renders closed while no demo session has expired. It sits in
 * the layout of the signed-in pages, inside the router and the data layer.
 */
export function DemoResetDialog() {
  const expiredSession = useStore(sessionStore, (state) => state.expiredSession);
  const navigate = useNavigate();
  const openDashboard = useCallback(
    () => navigate({ to: AFTER_LOGIN_PATH, replace: true }),
    [navigate],
  );
  const { open, isOpening, error } = useDemoSession({ onOpened: openDashboard });
  const callout = error === undefined ? undefined : DEMO_ERROR_CALLOUTS[error];

  return (
    <Dialog
      open={isDemoSession(expiredSession)}
      alert
      focusTitle
      size="sm"
      title={DEMO_RESET_TEXTS.title}
      description={DEMO_RESET_TEXTS.description}
      className={phoneSheet}
      icon={
        <span className={styles.mark}>
          <Icon name="refresh" />
        </span>
      }
      actions={
        <>
          <Link
            to={AFTER_LOGOUT_PATH}
            className={GO_TO_LOGIN_CLASS_NAME}
            onClick={forgetExpiredSession}
          >
            {DEMO_RESET_TEXTS.goToLogin}
          </Link>
          <Button variant="primary" isLoading={isOpening} onClick={() => void open()}>
            {isOpening ? DEMO_OPENING_LABEL : DEMO_RESET_TEXTS.reopen}
          </Button>
        </>
      }
    >
      {callout && <Callout message={callout.message} tone={callout.tone} />}
    </Dialog>
  );
}
