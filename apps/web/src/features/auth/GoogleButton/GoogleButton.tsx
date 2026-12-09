import { Button } from '@fanal/ui';
import type { Ref } from 'react';

import { GOOGLE_TEXTS } from '../constants/google';
import { GoogleMark } from '../GoogleMark/GoogleMark';
import * as styles from './GoogleButton.css';

/** Props of {@link GoogleButton}. */
export interface GoogleButtonProps {
  /**
   * Whether the sign-in is starting: the button turns grey, shows a spinner in place of the mark
   * and says « Connexion avec Google… ».
   *
   * @default false
   */
  isStarting?: boolean;
  /** Starts the sign-in; a click while it starts does nothing. */
  onClick?: () => void;
  /**
   * `submit` to send the form of `form` instead of calling `onClick` alone.
   *
   * @default 'button'
   */
  type?: 'button' | 'submit';
  /** Id of the form that the button sends, when it sits outside it, as in a dialog. */
  form?: string;
  /** Class added to the button, such as a width. */
  className?: string;
  /** Reference to the button, to give it the focus. */
  ref?: Ref<HTMLButtonElement>;
}

/**
 * « Continuer avec Google » of the Login mockup: the secondary button of the kit with the « G » of
 * Google in its circle before the label. The sign-in page shows it above the form, and the
 * session expired dialog of an account without a password in place of « Se reconnecter », as the
 * decision of 9 December 2026 on #147 asks.
 */
export function GoogleButton({
  isStarting = false,
  onClick,
  type = 'button',
  form,
  className,
  ref,
}: GoogleButtonProps) {
  return (
    <Button
      ref={ref}
      type={type}
      form={form}
      isLoading={isStarting}
      className={className}
      onClick={onClick}
    >
      {!isStarting && <GoogleMark className={styles.mark} />}
      {isStarting ? GOOGLE_TEXTS.starting : GOOGLE_TEXTS.button}
    </Button>
  );
}
