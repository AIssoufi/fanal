import { DocExternalLink } from '../../../components/DocExternalLink/DocExternalLink';
import { STATUS_PILLS } from '../constants';
import type { ComponentLink } from '../types';
import * as styles from './ComponentHeader.css';

/** Props of {@link ComponentHeader}. */
export interface ComponentHeaderProps {
  /** Groups above the component, such as « Composants / Actions »; left out without them. */
  breadcrumb?: string;
  /** Name of the component, such as `Button`: the only `h1` of the page. */
  name?: string;
  /** What the component is for, in French; left out without it. */
  description?: string;
  /** Links to its code, its mockup and its sheet; the row is left out without them. */
  links?: readonly ComponentLink[];
}

/**
 * Head of the page of a component (SbButtonDocs mockup): its groups, its name with the pills
 * « Stable » and « axe : 0 violation », its description, then its links, each opened in a new
 * tab.
 */
export function ComponentHeader({
  breadcrumb = '',
  name = '',
  description = '',
  links = [],
}: ComponentHeaderProps) {
  return (
    <header className={styles.header}>
      {breadcrumb !== '' && <span className={styles.breadcrumb}>{breadcrumb}</span>}
      <div className={styles.titleRow}>
        <h1 className={styles.title}>{name}</h1>
        <span className={styles.pill.status}>{STATUS_PILLS.status}</span>
        <span className={styles.pill.axe}>{STATUS_PILLS.axe}</span>
      </div>
      {description !== '' && <p className={styles.description}>{description}</p>}
      {links.length > 0 && (
        <div className={styles.links}>
          {links.map((link) => (
            <DocExternalLink key={link.href} href={link.href}>
              {link.label}
            </DocExternalLink>
          ))}
        </div>
      )}
    </header>
  );
}
