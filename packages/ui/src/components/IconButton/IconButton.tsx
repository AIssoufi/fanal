import type { ComponentPropsWithRef } from 'react';

import { joinClassNames } from '../../utils/classNames';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/types';
import * as styles from './IconButton.css';
import type { IconButtonVariant } from './types';
import { isAriaDisabled } from './utils';

/** Props of {@link IconButton}: its own, then those of the native `<button>`. */
export interface IconButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'aria-label'> {
  /**
   * Accessible name, the action the button does ("Fermer", "Mois suivant"). Required: the icon
   * alone tells nothing to a screen reader, and the button would have no name.
   */
  label: string;
  /** Icon drawn in the button, in the current text color. */
  icon?: IconName;
  /**
   * Look of the button. An unknown value renders the plain look.
   *
   * @default 'plain'
   */
  variant?: IconButtonVariant;
  /**
   * Native button type. It is `button` by default, so a button never submits a form by mistake.
   *
   * @default 'button'
   */
  type?: 'button' | 'submit' | 'reset';
}

/**
 * Square button of `control-lg` (44 px) that holds only an icon, for toolbars and for closing
 * dialogs. Its `label` names the action for assistive technologies. Children, such as the "B"
 * glyph of a bold button, are drawn after the icon.
 *
 * `disabled` dims the button and takes it out of the tab order. `aria-disabled` dims it too and
 * ignores its clicks, but keeps it in the tab order, so that a keyboard or a screen reader still
 * reaches it and reads why it is unavailable, from its `title` or `aria-describedby`.
 */
export function IconButton({
  label,
  icon,
  variant = 'plain',
  type = 'button',
  className,
  children,
  onClick,
  ...buttonProps
}: IconButtonProps) {
  const isUnavailable = isAriaDisabled(buttonProps['aria-disabled']);

  return (
    <button
      {...buttonProps}
      type={type}
      aria-label={label}
      className={joinClassNames([styles.iconButtonRecipe({ variant }), className])}
      onClick={isUnavailable ? undefined : onClick}
    >
      <Icon name={icon} className={styles.icon} />
      {children}
    </button>
  );
}
