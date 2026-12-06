import { Link } from '@tanstack/react-router';

import { textLink } from '../../../../styles/links.css';
import { NEW_TAB_TARGET } from '../constants';
import type { LegalPagePath } from '../types';
import { getNewTabLinkName } from '../utils';

/** Props of {@link NewTabLink}. */
export interface NewTabLinkProps {
  /**
   * Legal page that the link opens.
   *
   * @default '/mentions-legales'
   */
  to?: LegalPagePath;
  /** Section of the page to open at, such as `conditions`; the top of the page without one. */
  hash?: string;
  /** Visible text of the link. None by default: the link is then named by its hint alone. */
  children?: string;
}

/**
 * Link of the terms label that opens a legal page in a new tab, so that the form keeps what was
 * typed; its name ends with « (nouvel onglet) », which only screen readers read.
 */
export function NewTabLink({ to = '/mentions-legales', hash, children }: NewTabLinkProps) {
  return (
    <Link
      to={to}
      hash={hash}
      target={NEW_TAB_TARGET}
      aria-label={getNewTabLinkName(children)}
      className={textLink}
    >
      {children}
    </Link>
  );
}
