import { Button, Dialog, Icon } from '@fanal/ui';

import type { AccountResponse } from '../../../api/types';
import { useFocusWhen } from '../../../hooks/useFocusWhen/useFocusWhen';
import { RECONNECT_TEXTS } from '../constants/texts';
import type { ConnectionState } from '../types';
import { readConnectionState } from '../utils/expiry';
import { formatContinueTo } from '../utils/networks';
import { AccountRow } from './AccountRow/AccountRow';
import * as styles from './ReconnectDialog.css';
import { formatReconnectTitle, formatRenewalNotice } from './utils';

/** Width of the dialog, 560 px as in the mockup. */
const DIALOG_SIZE = 'md';

/** State of the account once the network renewed it. */
const RENEWED_STATE: ConnectionState = { kind: 'connected' };

/** Props of {@link ReconnectDialog}. */
export interface ReconnectDialogProps {
  /**
   * Whether the dialog is open. The caller sets it back to `false` in `onClose`.
   *
   * @default false
   */
  open?: boolean;
  /** Account to reconnect, or the account renewed once the network sent the browser back. */
  account?: AccountResponse;
  /**
   * How the connection of the account stands, in the time zone of the user. Without it, the
   * dialog reads it from the account now, in Paris.
   */
  connectionState?: ConnectionState;
  /**
   * Whether the network sent the browser back with the account renewed: the dialog then shows
   * « Compte reconnecté ».
   *
   * @default false
   */
  isDone?: boolean;
  /** The posts that the expiry stops, under « Publications concernées »; no box without them. */
  affectedPosts?: string;
  /**
   * Whether the reconnection is on its way to the network: « Continuer vers … » is then disabled.
   *
   * @default false
   */
  isReconnecting?: boolean;
  /** Called when the admin goes on to the network, to start the reconnection. */
  onReconnect?: () => void;
  /** Called when the user closes the dialog: « Plus tard », « Retour aux comptes », the close button or Escape. */
  onClose?: () => void;
}

/**
 * Dialog of the Reconnect mockup, from « Reconnecter » on the card of an account that expires or
 * expired. It shows the account and when its connection stops, the posts that would not go out,
 * then sends the admin to the network with « Continuer vers TikTok ». The network sends the
 * browser back to the accounts page, where the dialog opens on « Compte reconnecté », which takes
 * the focus.
 */
export function ReconnectDialog({
  open = false,
  account,
  connectionState,
  isDone = false,
  affectedPosts,
  isReconnecting = false,
  onReconnect,
  onClose,
}: ReconnectDialogProps) {
  const renewedRef = useFocusWhen<HTMLParagraphElement>(open && isDone);
  const network = account?.network;
  const state = connectionState ?? readConnectionState({ account });

  const actions = isDone ? (
    <Button variant="primary" onClick={onClose}>
      {RECONNECT_TEXTS.backToAccounts}
    </Button>
  ) : (
    <>
      <Button onClick={onClose}>{RECONNECT_TEXTS.later}</Button>
      <Button
        variant="primary"
        disabled={isReconnecting}
        onClick={() => {
          onReconnect?.();
        }}
      >
        {formatContinueTo(network)}
      </Button>
    </>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={formatReconnectTitle({ network, isDone })}
      actions={actions}
      size={DIALOG_SIZE}
    >
      <div className={styles.body}>
        <AccountRow account={account} state={isDone ? RENEWED_STATE : state} />
        {isDone ? (
          <p ref={renewedRef} tabIndex={-1} className={styles.renewed}>
            <span className={styles.renewedIcon}>
              <Icon name="check" />
            </span>
            {RECONNECT_TEXTS.renewed}
          </p>
        ) : (
          <div className={styles.pending}>
            <p className={styles.notice}>{formatRenewalNotice({ network, state })}</p>
            {affectedPosts && (
              <div className={styles.affected}>
                <p className={styles.affectedTitle}>{RECONNECT_TEXTS.affectedTitle}</p>
                <p className={styles.affectedText}>{affectedPosts}</p>
              </div>
            )}
            <p className={styles.kept}>{RECONNECT_TEXTS.kept}</p>
          </div>
        )}
      </div>
    </Dialog>
  );
}
