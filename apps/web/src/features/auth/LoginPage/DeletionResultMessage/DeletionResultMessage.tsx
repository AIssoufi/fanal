import { Icon } from '@fanal/ui';

import { useFocusOnMount } from '../../../../hooks/useFocusOnMount/useFocusOnMount';
import type { DeletionResult } from '../../store/deletionResultStore';
import { DELETION_RESULT_CONTENTS } from './constants';
import * as styles from './DeletionResultMessage.css';

/** Props of {@link DeletionResultMessage}. */
export interface DeletionResultMessageProps {
  /** How the deletion ended. */
  result: DeletionResult;
}

/**
 * Message under the title of the sign-in page that opens after the deletion of an account, in
 * place of its welcome, from the DeleteAccount mockup: « Compte supprimé » in green once the API
 * confirmed it, or the neutral « Suppression à vérifier » when nobody can tell whether the account
 * still exists (decision on #301). The message takes the focus once: the dialog that held it is
 * gone, and screen readers read the outcome first.
 *
 * @example
 * <DeletionResultMessage result="unconfirmed" />
 */
export function DeletionResultMessage({ result }: DeletionResultMessageProps) {
  const ref = useFocusOnMount<HTMLDivElement>(true);
  const { icon, title, text } = DELETION_RESULT_CONTENTS[result];

  return (
    <div ref={ref} role="status" tabIndex={-1} className={styles.message({ result })}>
      <Icon name={icon} className={styles.icon} />
      <div className={styles.texts}>
        <p className={styles.title}>{title}</p>
        <p className={styles.text}>{text}</p>
      </div>
    </div>
  );
}
