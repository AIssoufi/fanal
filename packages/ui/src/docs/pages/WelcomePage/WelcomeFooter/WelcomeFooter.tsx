import { BRAND_NAME } from '../../../../../.storybook/constants';
import { DocIcon } from '../../../components/DocIcon/DocIcon';
import { FOOTER } from '../constants';
import * as styles from './WelcomeFooter.css';

/** A link of the foot of the page. */
export interface FooterLink {
  /** Text of the link. */
  label: string;
  /** Address it opens, in a new tab. */
  href: string;
}

/** Props of {@link WelcomeFooter}. */
export interface WelcomeFooterProps {
  /** Version of `@fanal/ui`, such as `0.1.0`; left out without it. */
  version?: string;
  /** Date of the last update, written in full, such as `6 décembre 2026`; left out without it. */
  updatedOn?: string;
  /** Links on the right; the list is left out without them. */
  links?: readonly FooterLink[];
}

/**
 * Foot of the Accueil page (SbWelcome mockup): « Fanal UI 0.1.0 · Mis à jour le 6 décembre
 * 2026 », then the links to the app, the documentation of the API and the repository, each
 * opened in a new tab.
 */
export function WelcomeFooter({ version = '', updatedOn = '', links = [] }: WelcomeFooterProps) {
  const name = [BRAND_NAME, version].filter((part) => part !== '').join(' ');
  const update = updatedOn === '' ? '' : `${FOOTER.updatedOn} ${updatedOn}`;
  const summary = [name, update].filter((part) => part !== '').join(FOOTER.separator);

  return (
    <footer className={styles.footer}>
      <span>{summary}</span>
      {links.length > 0 && (
        <nav className={styles.links} aria-label={FOOTER.linksLabel}>
          {links.map((link) => (
            <a
              key={link.href}
              className={styles.link}
              href={link.href}
              target="_blank"
              rel="noreferrer"
            >
              {link.label}
              <DocIcon name="externalLink" className={styles.icon} />
            </a>
          ))}
        </nav>
      )}
    </footer>
  );
}
