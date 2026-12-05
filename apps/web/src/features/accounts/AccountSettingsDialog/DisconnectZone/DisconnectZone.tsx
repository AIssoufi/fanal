import { Button } from '@fanal/ui';
import { useEffect, useId, useRef, useState } from 'react';

import { useFocusRequest } from '../../../../hooks/useFocusRequest/useFocusRequest';
import { FormAlert } from '../../../auth/FormAlert/FormAlert';
import { DISCONNECT_ACCOUNT_TEXTS } from '../../constants/texts';
import { formatDisconnectConsequence, formatDisconnectWarning } from '../../utils/disconnection';
import * as styles from './DisconnectZone.css';

/** Props of {@link DisconnectZone}. */
export interface DisconnectZoneProps {
  /** Network of the account, which the warning names: « cette page » for a Facebook page. */
  network?: string;
  /** Scheduled posts of the account, which the confirmation counts. */
  scheduled?: number;
  /**
   * Whether the disconnection is on its way: the buttons of the confirmation wait.
   *
   * @default false
   */
  isDisconnecting?: boolean;
  /** Why the last disconnection failed, shown under the confirmation; nothing while none did. */
  error?: string;
  /**
   * Whether nothing can start, such as without an account or while the settings save.
   *
   * @default false
   */
  disabled?: boolean;
  /** Called on « Oui, déconnecter », to disconnect the account. */
  onDisconnect?: () => void;
}

/**
 * Box « Déconnecter ce compte » at the bottom of the AccountSettings dialog. It first tells what
 * the account loses beside « Déconnecter », which asks for a confirmation in its place: the
 * scheduled posts that go back to the drafts, « Oui, déconnecter » and « Garder le compte ».
 * The focus follows: to « Garder le compte », which the consequence describes, once asked, then
 * back to « Déconnecter » once kept, and to « Oui, déconnecter » after a failure, told under the
 * buttons.
 */
export function DisconnectZone({
  network,
  scheduled,
  isDisconnecting = false,
  error,
  disabled = false,
  onDisconnect,
}: DisconnectZoneProps) {
  const titleId = useId();
  const warningId = useId();
  const consequenceId = useId();
  const [isAsking, setIsAsking] = useState(false);
  // The failure of a try shows until the admin keeps the account.
  const [isFailureShown, setIsFailureShown] = useState(false);
  const { ref: keepRef, requestFocus: focusKeep } = useFocusRequest<HTMLButtonElement>();
  const { ref: disconnectRef, requestFocus: focusDisconnect } =
    useFocusRequest<HTMLButtonElement>();
  const confirmRef = useRef<HTMLButtonElement>(null);
  const isChoiceBlocked = disabled || isDisconnecting;

  // « Oui, déconnecter » waited, disabled, during the try: the failure gives it the focus back.
  useEffect(() => {
    if (error) {
      confirmRef.current?.focus();
    }
  }, [error]);

  /** Shows the confirmation in place of « Déconnecter ». */
  function ask() {
    setIsAsking(true);
    focusKeep();
  }

  /** Hides the confirmation, and keeps the account. */
  function keep() {
    setIsAsking(false);
    setIsFailureShown(false);
    focusDisconnect();
  }

  /** Disconnects the account. */
  function confirm() {
    setIsFailureShown(true);
    onDisconnect?.();
  }

  return (
    <div role="group" aria-labelledby={titleId} className={styles.zone}>
      <p id={titleId} className={styles.title}>
        {DISCONNECT_ACCOUNT_TEXTS.title}
      </p>
      {isAsking ? (
        <>
          <p id={consequenceId} className={styles.consequence}>
            {formatDisconnectConsequence(scheduled)}
          </p>
          <div className={styles.choices}>
            <Button
              ref={confirmRef}
              className={styles.confirm}
              aria-describedby={consequenceId}
              disabled={isChoiceBlocked}
              onClick={confirm}
            >
              {DISCONNECT_ACCOUNT_TEXTS.confirm}
            </Button>
            <Button
              ref={keepRef}
              aria-describedby={consequenceId}
              disabled={isChoiceBlocked}
              onClick={keep}
            >
              {DISCONNECT_ACCOUNT_TEXTS.keep}
            </Button>
          </div>
          <FormAlert>{isFailureShown ? error : undefined}</FormAlert>
        </>
      ) : (
        <div className={styles.offer}>
          <p id={warningId} className={styles.warning}>
            {formatDisconnectWarning(network)}
          </p>
          <Button
            ref={disconnectRef}
            className={styles.disconnect}
            aria-describedby={warningId}
            disabled={disabled}
            onClick={ask}
          >
            {DISCONNECT_ACCOUNT_TEXTS.disconnect}
          </Button>
        </div>
      )}
    </div>
  );
}
