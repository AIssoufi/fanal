import { BRAND_NAME } from '../../../../../.storybook/constants';
import { buttonRecipe } from '../../../../components/Button/Button.css';
import { Button } from '../../../../components/Button/Button';
import { StatusPill } from '../../../../components/StatusPill/StatusPill';
import { TextField } from '../../../../components/TextField/TextField';
import { Toast } from '../../../../components/Toast/Toast';
import { DocIcon } from '../../../components/DocIcon/DocIcon';
import { DocLink } from '../../../components/DocLink/DocLink';
import { HERO, HERO_PREVIEW } from '../constants';
import { formatComponentCount } from '../utils';
import { VERSION_PREFIX } from './constants';
import * as styles from './WelcomeHero.css';

/** Props of {@link WelcomeHero}. */
export interface WelcomeHeroProps {
  /** Version of `@fanal/ui`, such as `0.1.0`; its pill is left out without it. */
  version?: string;
  /** Number of components of the kit. */
  componentCount?: number;
  /** Title in the sidebar of the first component, which « Parcourir les composants » opens. */
  browseTitle?: string;
  /** Address of the app online, which « Ouvrir l’application » opens in a new tab. */
  appUrl?: string;
}

/**
 * Dark banner of the Accueil page (SbWelcome mockup): what the kit is, four pills, a link to the
 * components and one to the app, next to a card of real components of the kit.
 */
export function WelcomeHero({
  version = '',
  componentCount = 0,
  browseTitle = '',
  appUrl = '',
}: WelcomeHeroProps) {
  const pills = [
    version === '' ? undefined : VERSION_PREFIX + version,
    formatComponentCount(componentCount),
    HERO.themes,
    HERO.axe,
  ].filter((pill) => pill !== undefined);

  return (
    <section className={styles.hero}>
      <div className={styles.intro}>
        <span className={styles.eyebrow}>{HERO.eyebrow}</span>
        <h1 className={styles.title}>{BRAND_NAME}</h1>
        <p className={styles.description}>{HERO.description}</p>
        <ul className={styles.pills}>
          {pills.map((pill) => (
            <li key={pill} className={styles.pill}>
              {pill}
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <DocLink title={browseTitle} className={buttonRecipe({ variant: 'primary' })}>
            <DocIcon name="arrowRight" className={styles.arrow} />
            {HERO.browse}
          </DocLink>
          {appUrl !== '' && (
            <a className={styles.openApp} href={appUrl} target="_blank" rel="noreferrer">
              {HERO.openApp}
            </a>
          )}
        </div>
      </div>
      <div className={styles.preview}>
        <div className={styles.previewRow}>
          {HERO_PREVIEW.statuses.map((status) => (
            <StatusPill key={status} status={status} />
          ))}
        </div>
        <TextField label={HERO_PREVIEW.fieldLabel} />
        <div className={styles.previewRow}>
          <Button variant="primary">{HERO_PREVIEW.primary}</Button>
          <Button>{HERO_PREVIEW.secondary}</Button>
        </div>
        <Toast message={HERO_PREVIEW.toast} />
      </div>
    </section>
  );
}
