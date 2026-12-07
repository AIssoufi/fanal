import type { ReactNode } from 'react';

import { DocIcon } from '../DocIcon/DocIcon';
import * as styles from './DocExternalLink.css';

/** Props of {@link DocExternalLink}. */
export interface DocExternalLinkProps {
  /** Address the link opens; without it, the text shows alone, not as a link. */
  href?: string;
  /** Text of the link, such as « Dépôt GitHub ». */
  children?: ReactNode;
}

/**
 * Link of a documentation page that leaves the Storybook, such as « Dépôt GitHub » or « Code
 * source »: semibold accent text with the external link drawing, opened in a new tab, 44 px high
 * at least as every target of the kit.
 */
export function DocExternalLink({ href = '', children }: DocExternalLinkProps) {
  if (href === '') {
    return <span className={styles.link}>{children}</span>;
  }
  return (
    <a className={styles.link} href={href} target="_blank" rel="noreferrer">
      {children}
      <DocIcon name="externalLink" className={styles.icon} />
    </a>
  );
}
