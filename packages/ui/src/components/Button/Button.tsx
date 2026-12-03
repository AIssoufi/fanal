import type { ComponentPropsWithRef } from 'react';

import { joinClassNames } from '../../utils/classNames';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/types';
import * as styles from './Button.css';
import type { ButtonVariant } from './types';

/** Props of {@link Button}: its own, then those of the native `<button>`. */
export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  /**
   * Role of the button. An unknown value renders the secondary look.
   *
   * @default 'secondary'
   */
  variant?: ButtonVariant;
  /** Icon drawn before the label, such as `plus` for "Ajouter une réponse". Decorative. */
  icon?: IconName;
  /**
   * Native button type. It is `button` by default, so a button never submits a form by mistake.
   *
   * @default 'button'
   */
  type?: 'button' | 'submit' | 'reset';
}

/**
 * Text button of Fanal, `control-lg` high, with an optional leading icon.
 *
 * The label is a verb in the infinitive, without a final period. To make a link look like a
 * button, give it the class of `buttonRecipe` instead.
 */
export function Button({
  variant = 'secondary',
  icon,
  type = 'button',
  className,
  children,
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      {...buttonProps}
      type={type}
      className={joinClassNames([styles.buttonRecipe({ variant }), className])}
    >
      <Icon name={icon} className={styles.icon} />
      {children}
    </button>
  );
}
