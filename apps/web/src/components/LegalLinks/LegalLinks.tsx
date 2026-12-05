import { Link } from '@tanstack/react-router';

import { LEGAL_LINKS_ALIGNS, LEGAL_LINKS_TEXTS } from './constants';
import * as styles from './LegalLinks.css';
import type { LegalLinksAlign } from './types';

/** Props of {@link LegalLinks}. */
export interface LegalLinksProps {
  /**
   * Alignment of the links: `center` under the forms and in the phone menu, `start` at the
   * bottom of the profile. An unknown one centers them.
   *
   * @default 'center'
   */
  align?: LegalLinksAlign;
  /**
   * Whether the privacy link gives the full name, « Politique de confidentialité », as the
   * profile does, rather than « Confidentialité ».
   *
   * @default false
   */
  hasFullPrivacyName?: boolean;
}

/**
 * Links to the mentions légales and the privacy policy, in a navigation landmark « Informations
 * légales », as at the bottom of the Login, Signup, Profile and MobileMenu mockups. Must be
 * rendered inside a router.
 */
export function LegalLinks({ align = 'center', hasFullPrivacyName = false }: LegalLinksProps) {
  const isKnownAlign = LEGAL_LINKS_ALIGNS.includes(align);

  return (
    <nav
      aria-label={LEGAL_LINKS_TEXTS.label}
      className={styles.links({ align: isKnownAlign ? align : 'center' })}
    >
      <Link to="/mentions-legales" className={styles.link}>
        {LEGAL_LINKS_TEXTS.legalNotice}
      </Link>
      <Link to="/confidentialite" className={styles.link}>
        {hasFullPrivacyName ? LEGAL_LINKS_TEXTS.privacyFull : LEGAL_LINKS_TEXTS.privacy}
      </Link>
    </nav>
  );
}
