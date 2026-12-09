import { Button, Callout } from '@fanal/ui';

import { AUTH_MESSAGES } from '../../constants/messages';
import * as styles from './AddressUnreachable.css';

/** Props of {@link AddressUnreachable}. */
export interface AddressUnreachableProps {
  /**
   * Whether the address is read again, which keeps « Réessayer » busy.
   *
   * @default false
   */
  isRetrying?: boolean;
  /** Reads the address again; « Réessayer » does nothing without it. */
  onRetry?: () => unknown;
}

/**
 * Red callout of the step of the sign-up with Google when the address and the name that Google
 * gave cannot be read on opening, in place of the box of the account and the form: « Le serveur
 * ne répond pas. Vérifiez votre connexion puis réessayez. », then « Réessayer », the secondary
 * button of the kit, which reads them again (decision of the designer on écart #144, state
 * « Adresse illisible à l’ouverture » of the SignupGoogle mockup).
 */
export function AddressUnreachable({ isRetrying = false, onRetry }: AddressUnreachableProps) {
  return (
    <Callout message={AUTH_MESSAGES.serverUnreachable} tone="danger">
      <Button
        variant="secondary"
        isLoading={isRetrying}
        className={styles.retry}
        onClick={() => {
          void onRetry?.();
        }}
      >
        {AUTH_MESSAGES.retry}
      </Button>
    </Callout>
  );
}
