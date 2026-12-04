import type { ReactNode } from 'react';

import { PAGES } from '../../../../../router/constants';
import { PROFILE_TEXTS } from '../../../constants/texts';
import * as styles from './ProfileHeader.css';

/** Props of {@link ProfileHeader}. */
export interface ProfileHeaderProps {
  /** Actions on the right of the title, such as the "Enregistrer" button. */
  actions?: ReactNode;
}

/**
 * Header of the profile page, from the Profile mockup: "Compte" above the title "Mon profil",
 * and the actions of the page on the right, which wrap under the title on a narrow screen.
 */
export function ProfileHeader({ actions }: ProfileHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.titles}>
        <p className={styles.eyebrow}>{PROFILE_TEXTS.eyebrow}</p>
        <h1 className={styles.title}>{PAGES.profile.title}</h1>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
