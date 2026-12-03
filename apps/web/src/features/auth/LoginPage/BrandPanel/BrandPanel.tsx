import { LogoMark } from '@fanal/ui';

import { BrandIllustration } from './BrandIllustration/BrandIllustration';
import * as styles from './BrandPanel.css';
import { BRAND_DESCRIPTION, BRAND_PANEL_LABEL, BRAND_TAGLINE } from './constants';

/**
 * Dark half of the sign-in page, from the Login mockup: the Fanal brand, the illustration of the
 * lantern, then the promise of the app. A region named "Fanal", as in the mockup.
 */
export function BrandPanel() {
  return (
    <section aria-label={BRAND_PANEL_LABEL} className={styles.panel}>
      <div className={styles.brand}>
        <LogoMark tone="nav" />
        Fanal
      </div>
      <BrandIllustration />
      <div className={styles.pitch}>
        <p className={styles.tagline}>{BRAND_TAGLINE}</p>
        <p className={styles.description}>{BRAND_DESCRIPTION}</p>
      </div>
    </section>
  );
}
