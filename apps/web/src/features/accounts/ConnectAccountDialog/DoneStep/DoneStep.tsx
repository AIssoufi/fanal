import { Icon } from '@fanal/ui';
import type { Ref } from 'react';

import { CONNECT_TEXTS } from '../../constants/texts';
import { formatAddedTitle } from '../../utils/summary';
import * as styles from './DoneStep.css';

/** Props of {@link DoneStep}. */
export interface DoneStepProps {
  /** Network of the account connected; « Compte connecté » without a known one. */
  network?: string;
  /** Reference to the title, which the dialog focuses when the step shows. */
  titleRef?: Ref<HTMLParagraphElement>;
}

/**
 * « C’est fait » step of the ConnectAccount mockup, once the network sent the browser back with
 * the account connected: a tick in a round mark, the account added, and where it now appears.
 */
export function DoneStep({ network, titleRef }: DoneStepProps) {
  return (
    <div className={styles.step}>
      <span className={styles.mark}>
        <Icon name="check" />
      </span>
      <p ref={titleRef} tabIndex={-1} className={styles.title}>
        {formatAddedTitle(network)}
      </p>
      <p className={styles.description}>{CONNECT_TEXTS.doneDescription}</p>
    </div>
  );
}
