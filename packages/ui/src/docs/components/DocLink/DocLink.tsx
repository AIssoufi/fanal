import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { SELECT_STORY } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';

import { isPlainClick, toStorybookHref } from '../../utils/storybookLinks';

/** Props of {@link DocLink}. */
export interface DocLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** Title of the page or the component in the sidebar, such as `Fondations/Couleurs`. */
  title?: string;
}

/**
 * Link from a documentation page to another entry of the sidebar. A plain click asks the
 * interface of Storybook to open the entry, without reloading it; the address keeps working for a
 * new tab. Without a title, it links the first entry.
 */
export function DocLink({ title = '', onClick, children, ...props }: DocLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (!isPlainClick(event)) {
      return;
    }
    event.preventDefault();
    addons.getChannel().emit(SELECT_STORY, { title });
  };

  return (
    <a {...props} href={toStorybookHref(title)} target="_top" onClick={handleClick}>
      {children}
    </a>
  );
}
