import type { ComponentPropsWithRef, MouseEvent } from 'react';

import { joinClassNames } from '../../utils/classNames';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/types';
import { Spinner } from '../Spinner/Spinner';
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
  /**
   * Whether the action of the button is running, such as "Ouverture de la démo…": the button
   * turns grey, a turning mark replaces its icon, and it ignores clicks and form submission. It
   * stays focusable (`aria-disabled`, not `disabled`), so the keyboard focus is not lost, and
   * tells the wait with `aria-busy`. Give it the label of the running action.
   *
   * @default false
   */
  isLoading?: boolean;
}

/**
 * Text button of Fanal, `control-lg` high, with an optional leading icon, and a loading state
 * while its action runs.
 *
 * The label is a verb in the infinitive, without a final period. To make a link look like a
 * button, give it the class of `buttonRecipe` instead.
 */
export function Button({
  variant = 'secondary',
  icon,
  type = 'button',
  isLoading = false,
  className,
  children,
  onClick,
  ...buttonProps
}: ButtonProps) {
  /** Runs the action, unless it is already running: a click then neither acts nor submits. */
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (isLoading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...buttonProps}
      type={type}
      aria-disabled={isLoading || buttonProps['aria-disabled']}
      aria-busy={isLoading || buttonProps['aria-busy']}
      className={joinClassNames([styles.buttonRecipe({ variant }), className])}
      onClick={handleClick}
    >
      {isLoading ? (
        <Spinner className={styles.icon} />
      ) : (
        <Icon name={icon} className={styles.icon} />
      )}
      {children}
    </button>
  );
}
