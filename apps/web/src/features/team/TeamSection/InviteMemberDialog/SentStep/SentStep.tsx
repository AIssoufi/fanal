import { Icon } from '@fanal/ui';

import { useFocusOnMount } from '../../../../../hooks/useFocusOnMount/useFocusOnMount';
import { formatSentDetails, formatSentTitle } from '../../../utils/labels';
import * as styles from './SentStep.css';

/** Props of {@link SentStep}. */
export interface SentStepProps {
  /** Address invited, as the API answered it. The step renders nothing without it. */
  email?: string;
  /** Role of the invitation, as the API answered it. */
  role?: string;
}

/**
 * "C’est envoyé" step of the InviteMember mockup: an envelope in a round mark, "Invitation
 * envoyée à …", then the role and how long the link lasts. Its first line takes the focus when it
 * appears, since the send button that the user pressed is gone.
 */
export function SentStep({ email, role }: SentStepProps) {
  const titleRef = useFocusOnMount<HTMLParagraphElement>(true);
  if (email === undefined || email === '') {
    return null;
  }

  return (
    <div className={styles.step}>
      <span className={styles.mark}>
        <Icon name="mail" />
      </span>
      <p ref={titleRef} tabIndex={-1} className={styles.title}>
        {formatSentTitle(email)}
      </p>
      <p className={styles.details}>{formatSentDetails(role)}</p>
    </div>
  );
}
