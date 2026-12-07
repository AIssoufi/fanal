import { Button, Callout } from '@fanal/ui';
import { useState } from 'react';

import type { GoogleSignInFailure } from '../../../../router/types';
import { GOOGLE_ERROR_CALLOUTS, GOOGLE_TEXTS } from '../../constants/google';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn/useGoogleSignIn';
import { useGoogleSignInFailure } from '../../hooks/useGoogleSignInFailure/useGoogleSignInFailure';
import * as styles from './GoogleSignIn.css';

/** Props of {@link GoogleSignIn}. */
export interface GoogleSignInProps {
  /**
   * Reads, at the click, whether to stay signed in on this computer: the box of the form under
   * it. The session ends with the browser without it.
   */
  getRemember?: () => boolean;
  /** Page of the app to open once signed in, from `?retour=`; the dashboard when missing. */
  returnPath?: string;
  /** Why the last sign-in with Google failed, from `?echec=`, as the API sends the browser back. */
  failure?: GoogleSignInFailure;
}

/**
 * « Continuer avec Google » and the separator « ou avec votre e-mail » of the Login and
 * MobileLogin mockups, above the sign-in form. The button sends the browser to Google with the
 * choice of the box « Rester connecté » and the page of `retour`; while the API prepares the page
 * of Google, it turns grey and says « Connexion avec Google… ». The reason of a failure shows
 * under it: the one that the address brought back from Google, until the next try, or the one of
 * a start that failed. The separator is hidden from screen readers, as in the mockups.
 */
export function GoogleSignIn({ getRemember, returnPath, failure }: GoogleSignInProps) {
  const openingFailure = useGoogleSignInFailure({ failure, returnPath });
  const { start, isStarting, error } = useGoogleSignIn();
  const [hasStarted, setHasStarted] = useState(false);
  const shownError = error ?? (hasStarted ? undefined : openingFailure);
  const callout = shownError === undefined ? undefined : GOOGLE_ERROR_CALLOUTS[shownError];

  return (
    <>
      <div className={styles.google}>
        <Button
          isLoading={isStarting}
          className={styles.button}
          onClick={() => {
            setHasStarted(true);
            void start({ remember: getRemember?.() ?? false, returnPath });
          }}
        >
          {!isStarting && (
            <span aria-hidden="true" className={styles.mark}>
              {GOOGLE_TEXTS.mark}
            </span>
          )}
          {isStarting ? GOOGLE_TEXTS.starting : GOOGLE_TEXTS.button}
        </Button>
        <Callout message={callout?.message} tone={callout?.tone} />
      </div>
      <div aria-hidden="true" className={styles.separator}>
        <span className={styles.line} />
        {GOOGLE_TEXTS.separator}
        <span className={styles.line} />
      </div>
    </>
  );
}
