import { AuthLink } from '../../AuthLink/AuthLink';
import { GoogleMark } from '../../GoogleMark/GoogleMark';
import { GOOGLE_SIGNUP_TEXTS } from '../constants';
import * as styles from './GoogleIdentityBox.css';

/** Props of {@link GoogleIdentityBox}. */
export interface GoogleIdentityBoxProps {
  /** Name that Google gave; the box shows the address alone without it. */
  name?: string | null;
  /** Address that Google verified. */
  email?: string;
}

/**
 * Read-only box of the Google account that signs up, at the top of the step of the sign-up with
 * Google: the mark of Google, the name and the address that Google gave, and « Changer de
 * compte », which leads back to the sign-in page to pick another account.
 */
export function GoogleIdentityBox({ name, email }: GoogleIdentityBoxProps) {
  return (
    <div className={styles.box}>
      <div className={styles.account}>
        <GoogleMark />
        <div className={styles.identity}>
          {name && <p className={styles.name}>{name}</p>}
          {email && <p className={styles.email}>{email}</p>}
        </div>
      </div>
      <AuthLink to="/connexion" className={styles.change}>
        {GOOGLE_SIGNUP_TEXTS.changeAccount}
      </AuthLink>
    </div>
  );
}
