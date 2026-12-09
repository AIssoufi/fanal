import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { LegalLinks } from '../../../components/LegalLinks/LegalLinks';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useFocusWhen } from '../../../hooks/useFocusWhen/useFocusWhen';
import { PAGES } from '../../../router/constants';
import { AuthCardPage } from '../AuthCardPage/AuthCardPage';
import { AuthLink } from '../AuthLink/AuthLink';
import { AFTER_SIGNUP_PATH } from '../constants/forms';
import { AddressUnreachable } from './AddressUnreachable/AddressUnreachable';
import { GOOGLE_SIGNUP_TEXTS } from './constants';
import { GoogleSignupForm } from './GoogleSignupForm/GoogleSignupForm';
import { useGoogleSignUpAddress } from './hooks/useGoogleSignUpAddress/useGoogleSignUpAddress';
import { SignupEnd } from './SignupEnd/SignupEnd';
import * as styles from './GoogleSignupPage.css';

/**
 * Step of the sign-up with Google (`/inscription/google`), where the API sends an address that
 * Google verified without an account of Fanal. It is the card of the Signup page, as the decision
 * of 9 December 2026 on #135 describes it: the Google account in a read-only box, then what
 * Google does not give, the name of the brand, the acceptance of the terms, and the name of the
 * user when Google gave none. Once the account is created, the app opens the accounts page, as
 * after a sign-up. An expired sign-up shows the way back to the sign-in instead of the form; an
 * address that the API could not give shows « Réessayer » (écart #144). Once a new read ends on
 * the form or on the expired sign-up, the button is gone, and the title takes the focus.
 */
export function GoogleSignupPage() {
  useDocumentTitle(PAGES.googleSignup.documentTitle);
  const navigate = useNavigate();
  const { account, isExpired, isUnreachable, isRetrying, retry } = useGoogleSignUpAddress();
  const [hasRetried, setHasRetried] = useState(false);
  const hasRetryEnded = hasRetried && !isUnreachable;
  const titleRef = useFocusWhen<HTMLHeadingElement>(hasRetryEnded);

  return (
    <AuthCardPage width="wide" footer={<LegalLinks />}>
      <div className={styles.heading}>
        <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
          {PAGES.googleSignup.title}
        </h1>
        <p className={styles.subtitle}>{GOOGLE_SIGNUP_TEXTS.subtitle}</p>
      </div>
      {isExpired && <SignupEnd message={GOOGLE_SIGNUP_TEXTS.expired} />}
      {isUnreachable && (
        <AddressUnreachable
          isRetrying={isRetrying}
          onRetry={() => {
            setHasRetried(true);
            return retry();
          }}
        />
      )}
      {account && (
        <GoogleSignupForm
          account={account}
          onSignedUp={() => navigate({ to: AFTER_SIGNUP_PATH })}
        />
      )}
      <p className={styles.switchAccount}>
        {GOOGLE_SIGNUP_TEXTS.hasOtherAccount}{' '}
        <AuthLink to="/connexion" className={styles.logIn}>
          {GOOGLE_SIGNUP_TEXTS.logIn}
        </AuthLink>
      </p>
    </AuthCardPage>
  );
}
