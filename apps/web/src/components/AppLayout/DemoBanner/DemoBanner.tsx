import { Icon } from '@fanal/ui';

import { hiddenOnPhone } from '../../../styles/visibility.css';
import { ResponsiveText } from '../../ResponsiveText/ResponsiveText';
import { CreateAccountLink } from '../CreateAccountLink/CreateAccountLink';
import { DEMO_BANNER_TEXTS } from './constants';
import * as styles from './DemoBanner.css';

/**
 * Banner of the demo, from the DemoAccess and MobileDemo mockups: at the top of the content of
 * every signed-in page of Visiteur Démo, it tells that the demo is shared and comes back to zero
 * each night, with « Créer mon compte », which leaves the demo for the sign-up page. A phone shows
 * one shorter line without the link. It cannot be closed, and screen readers find it as a note
 * named « Démo », read once rather than announced.
 */
export function DemoBanner() {
  return (
    <div role="note" aria-label={DEMO_BANNER_TEXTS.label} className={styles.banner}>
      <Icon name="info" className={styles.icon} />
      <span className={styles.message}>
        <ResponsiveText
          wide={DEMO_BANNER_TEXTS.message}
          compact={DEMO_BANNER_TEXTS.compactMessage}
          from="tablet"
        />
      </span>
      <CreateAccountLink className={`${styles.link} ${hiddenOnPhone}`} />
    </div>
  );
}
