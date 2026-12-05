import { Button, Icon } from '@fanal/ui';

import { useFocusOnMount } from '../../../../../hooks/useFocusOnMount/useFocusOnMount';
import { INVITATION_TEXTS } from '../../constants';
import * as styles from './InvitationLoadError.css';

/** Props of {@link InvitationLoadError}. */
export interface InvitationLoadErrorProps {
  /**
   * Whether the invitation is read again, which keeps « Réessayer » busy.
   *
   * @default false
   */
  isRetrying?: boolean;
  /**
   * Whether the title takes the focus when it appears, as when it replaces a step whose button
   * the user pressed.
   *
   * @default false
   */
  autoFocus?: boolean;
  /** Reads the invitation again; « Réessayer » does nothing without it. */
  onRetry?: () => unknown;
}

/**
 * Card of an invitation that the API did not give, on a lost network or a server error, from the
 * Invitation mockup: a round alert mark, « Impossible d’ouvrir l’invitation », that the link still
 * works, then « Réessayer ». It stands in for the server error page, whose navigation means
 * nothing to a visitor without an account.
 */
export function InvitationLoadError({
  isRetrying = false,
  autoFocus = false,
  onRetry,
}: InvitationLoadErrorProps) {
  const titleRef = useFocusOnMount<HTMLHeadingElement>(autoFocus);

  return (
    <div className={styles.step}>
      <span aria-hidden="true" className={styles.mark}>
        <Icon name="alert" />
      </span>
      <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
        {INVITATION_TEXTS.loadErrorTitle}
      </h1>
      <p className={styles.text}>{INVITATION_TEXTS.loadErrorText}</p>
      <Button
        variant="primary"
        icon="refresh"
        isLoading={isRetrying}
        className={styles.retry}
        onClick={() => {
          void onRetry?.();
        }}
      >
        {INVITATION_TEXTS.retry}
      </Button>
    </div>
  );
}
