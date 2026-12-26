import { Icon } from '@fanal/ui';

import { useFocusOnMount } from '../../../../hooks/useFocusOnMount/useFocusOnMount';
import { LOGIN_TEXTS } from '../constants';
import * as styles from './DeletionResultMessage.css';

/**
 * « Compte supprimé », under the title of the sign-in page that opens after the deletion of an
 * account, in place of its welcome, from the DeleteAccount mockup. The message takes the focus
 * once: the dialog that held it is gone, and screen readers read the outcome first.
 */
export function DeletionResultMessage() {
  const ref = useFocusOnMount<HTMLDivElement>(true);

  return (
    <div ref={ref} role="status" tabIndex={-1} className={styles.message}>
      <Icon name="check" className={styles.icon} />
      <div className={styles.texts}>
        <p className={styles.title}>{LOGIN_TEXTS.accountDeletedTitle}</p>
        <p className={styles.text}>{LOGIN_TEXTS.accountDeletedText}</p>
      </div>
    </div>
  );
}
