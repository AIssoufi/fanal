import { Callout } from '@fanal/ui';
import { useNavigate } from '@tanstack/react-router';

import { LegalLinks } from '../../../components/LegalLinks/LegalLinks';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { AuthCardPage } from '../AuthCardPage/AuthCardPage';
import { AuthLink } from '../AuthLink/AuthLink';
import { AFTER_SIGNUP_PATH } from '../constants/forms';
import { AUTH_MESSAGES } from '../constants/messages';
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
 * after a sign-up. An expired sign-up shows the way back to the sign-in instead of the form.
 */
export function GoogleSignupPage() {
  useDocumentTitle(PAGES.googleSignup.documentTitle);
  const navigate = useNavigate();
  const { account, isExpired, isUnreachable } = useGoogleSignUpAddress();

  return (
    <AuthCardPage width="wide" footer={<LegalLinks />}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{PAGES.googleSignup.title}</h1>
        <p className={styles.subtitle}>{GOOGLE_SIGNUP_TEXTS.subtitle}</p>
      </div>
      {isExpired && <SignupEnd message={GOOGLE_SIGNUP_TEXTS.expired} />}
      {isUnreachable && <Callout message={AUTH_MESSAGES.serverUnreachable} tone="danger" />}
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
