import { Icon } from '@fanal/ui';
import type { Ref } from 'react';

import { GoogleMark } from '../../../../../../../auth/GoogleMark/GoogleMark';
import { DELETION_TEXTS } from '../../../../../../constants/deletion';
import * as styles from './ConfirmedAccount.css';

/** Props of {@link ConfirmedAccount}. */
export interface ConfirmedAccountProps {
  /** Name of the user. */
  name: string;
  /** Address of the account, which the Google account shares. */
  email: string;
  /** Ref of « Identité confirmée », which takes the focus when the user comes back from Google. */
  confirmedRef?: Ref<HTMLParagraphElement>;
}

/**
 * Account that Google confirmed, in place of the password and of « Continuer avec Google »: the
 * mark of Google, the name and the address, then « Identité confirmée » (DeleteAccount mockup).
 */
export function ConfirmedAccount({ name, email, confirmedRef }: ConfirmedAccountProps) {
  return (
    <div className={styles.row}>
      <div className={styles.account}>
        <GoogleMark className={styles.mark} />
        <div className={styles.identity}>
          <span className={styles.name}>{name}</span>
          <span className={styles.email}>{email}</span>
        </div>
      </div>
      <p ref={confirmedRef} tabIndex={-1} className={styles.confirmed}>
        <Icon name="check" className={styles.check} />
        {DELETION_TEXTS.confirmed}
      </p>
    </div>
  );
}
