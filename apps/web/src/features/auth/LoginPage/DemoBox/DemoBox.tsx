import { Button, Callout } from '@fanal/ui';
import { useId } from 'react';

import { DEMO_ERROR_CALLOUTS, DEMO_OPENING_LABEL } from '../../constants/demo';
import { useDemoSession } from '../../hooks/useDemoSession/useDemoSession';
import { DEMO_BOX_TEXTS } from './constants';
import * as styles from './DemoBox.css';

/** Props of {@link DemoBox}. */
export interface DemoBoxProps {
  /** Called once the demo session is open, to leave the sign-in page. */
  onOpened?: () => unknown;
}

/**
 * Box "Découvrir sans compte" of the sign-in page, from the Login and DemoAccess mockups: a title,
 * a sentence, then "Essayer la démo", which opens the shared demo account. While the session
 * opens, the button turns grey and says "Ouverture de la démo…"; a failure shows its reason under
 * it, and the button works again. The sign-in form next to it stays usable.
 */
export function DemoBox({ onOpened }: DemoBoxProps) {
  const titleId = useId();
  const { open, isOpening, error } = useDemoSession({ onOpened });
  const callout = error === undefined ? undefined : DEMO_ERROR_CALLOUTS[error];

  return (
    <section aria-labelledby={titleId} className={styles.box}>
      <div className={styles.heading}>
        <h2 id={titleId} className={styles.title}>
          {DEMO_BOX_TEXTS.title}
        </h2>
        <p className={styles.description}>{DEMO_BOX_TEXTS.description}</p>
      </div>
      <Button isLoading={isOpening} className={styles.button} onClick={() => void open()}>
        {isOpening ? DEMO_OPENING_LABEL : DEMO_BOX_TEXTS.open}
      </Button>
      <Callout message={callout?.message} tone={callout?.tone} />
    </section>
  );
}
