import { Button, buttonRecipe, Dialog } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import type { Network } from '../../../api/types';
import { useFocusWhen } from '../../../hooks/useFocusWhen/useFocusWhen';
import { CONNECT_TEXTS } from '../constants/texts';
import { formatContinueTo } from '../utils/networks';
import { AuthorizeStep } from './AuthorizeStep/AuthorizeStep';
import * as styles from './ConnectAccountDialog.css';
import { CONNECT_STEPS } from './constants';
import { DoneStep } from './DoneStep/DoneStep';
import { NetworkStep } from './NetworkStep/NetworkStep';
import { StepProgress } from './StepProgress/StepProgress';
import type { ConnectStep } from './types';
import { formatStepLabel } from './utils';

/** Class of the link « Créer une publication », drawn as the primary button of the mockup. */
const COMPOSE_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/** Width of the dialog, 640 px as in the mockup. */
const DIALOG_SIZE = 'lg';

/** Props of {@link ConnectAccountDialog}. */
export interface ConnectAccountDialogProps {
  /**
   * Whether the dialog is open. The caller sets it back to `false` in `onClose`, and mounts a new
   * dialog for the next connection, so that it starts at the choice of the network.
   *
   * @default false
   */
  open?: boolean;
  /** Name of the workspace that the account joins, in the first step. */
  workspaceName?: string;
  /**
   * Whether the network sent the browser back with the account connected: the dialog then shows
   * its end, « C’est fait ».
   *
   * @default false
   */
  isDone?: boolean;
  /** Network of the account connected, at the end. */
  connectedNetwork?: string;
  /**
   * Whether the connection is on its way to the network: « Continuer vers … » is then disabled.
   *
   * @default false
   */
  isConnecting?: boolean;
  /** Called with the network picked when the user goes on to it, to start the connection. */
  onConnect?: (network: Network) => void;
  /** Called when the user closes the dialog: « Annuler », « Retour aux comptes », the close button or Escape. */
  onClose?: () => void;
}

/**
 * « Connecter un compte » dialog of the ConnectAccount mockup. The admin picks a network, reads
 * what Fanal may do on the account, then goes on to the network, which sends the browser back to
 * the accounts page; the dialog then opens on « C’est fait », with « Créer une publication ». The
 * line above the title tells the step, and bars show the progress. The mockup's step « Choisir
 * les comptes » is left out: a connection brings one account. Must be rendered inside a router,
 * for its link.
 */
export function ConnectAccountDialog({
  open = false,
  workspaceName,
  isDone = false,
  connectedNetwork,
  isConnecting = false,
  onConnect,
  onClose,
}: ConnectAccountDialogProps) {
  const [step, setStep] = useState<ConnectStep>('network');
  const [network, setNetwork] = useState<Network>();
  const doneTitleRef = useFocusWhen<HTMLParagraphElement>(open && isDone);
  const shownStep = isDone ? undefined : step;
  const reached = isDone ? CONNECT_STEPS.length : CONNECT_STEPS.indexOf(step) + 1;

  /** Sends the browser to the network picked, once it is known. */
  function goToNetwork() {
    if (network !== undefined) {
      onConnect?.(network);
    }
  }

  let title: string = CONNECT_TEXTS.title;
  let content = (
    <NetworkStep workspaceName={workspaceName} network={network} onSelect={setNetwork} />
  );
  let actions = (
    <>
      <Button onClick={onClose}>{CONNECT_TEXTS.cancel}</Button>
      <Button
        variant="primary"
        disabled={network === undefined}
        onClick={() => {
          setStep('authorize');
        }}
      >
        {CONNECT_TEXTS.next}
      </Button>
    </>
  );
  if (isDone) {
    title = CONNECT_TEXTS.doneTitle;
    content = <DoneStep network={connectedNetwork} titleRef={doneTitleRef} />;
    actions = (
      <>
        <Button onClick={onClose}>{CONNECT_TEXTS.backToAccounts}</Button>
        <Link to="/publier" className={COMPOSE_CLASS_NAME}>
          {CONNECT_TEXTS.compose}
        </Link>
      </>
    );
  } else if (step === 'authorize') {
    title = CONNECT_TEXTS.authorizeTitle;
    content = <AuthorizeStep network={network} />;
    actions = (
      <>
        <Button
          onClick={() => {
            setStep('network');
          }}
        >
          {CONNECT_TEXTS.back}
        </Button>
        <Button variant="primary" disabled={isConnecting} onClick={goToNetwork}>
          {formatContinueTo(network)}
        </Button>
      </>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      icon={<p className={styles.stepLabel}>{formatStepLabel(shownStep)}</p>}
      actions={actions}
      size={DIALOG_SIZE}
    >
      <div className={styles.body}>
        <StepProgress reached={reached} total={CONNECT_STEPS.length} />
        {content}
      </div>
    </Dialog>
  );
}
