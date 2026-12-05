import { Card, Icon } from '@fanal/ui';

import { ResponsiveText } from '../../../../../components/ResponsiveText/ResponsiveText';
import { PROFILE_TEXTS, DEMO_PROFILE_TEXTS } from '../../../constants/texts';
import * as styles from './DemoPasswordCard.css';

/**
 * Card « Mot de passe » of Visiteur Démo, from the DemoProfile mockup: a lock and the sentence that
 * tells why there is no password to change, without a form. A phone writes the shorter sentence
 * of the MobileDemo mockup; screen readers read the long one everywhere.
 */
export function DemoPasswordCard() {
  return (
    <Card title={PROFILE_TEXTS.passwordTitle}>
      <div className={styles.row}>
        <Icon name="lock" className={styles.icon} />
        <p className={styles.text}>
          <ResponsiveText
            wide={DEMO_PROFILE_TEXTS.noPassword}
            compact={DEMO_PROFILE_TEXTS.noPasswordCompact}
            from="tablet"
          />
        </p>
      </div>
    </Card>
  );
}
