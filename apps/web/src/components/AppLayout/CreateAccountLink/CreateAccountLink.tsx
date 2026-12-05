import { Link } from '@tanstack/react-router';
import type { MouseEvent } from 'react';

import { DEMO_TEXTS } from '../../../constants/demo';
import { SIGNUP_PATH } from '../../../features/auth/constants/forms';
import { useLogOut } from '../../../features/auth/hooks/useLogOut/useLogOut';

/** Props of {@link CreateAccountLink}. */
export interface CreateAccountLinkProps {
  /** Class of the link, which the banner draws as a link and the phone menu as a button. */
  className?: string;
}

/**
 * « Créer mon compte » of the demo, from the DemoAccess and MobileDemo mockups: a link to the
 * sign-up page that first signs the visitor out of the demo, so that the page opens without the
 * shared session. While the sign-out is on its way, further clicks do nothing; a failure keeps
 * the visitor in the demo and tells it in a toast (`useLogOut`).
 */
export function CreateAccountLink({ className }: CreateAccountLinkProps) {
  const { logOut, isLoggingOut } = useLogOut();

  /** Leaves the demo, then opens the sign-up page, in place of the plain navigation. */
  function leaveForSignUp(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (!isLoggingOut) {
      void logOut({ to: SIGNUP_PATH });
    }
  }

  return (
    <Link
      to={SIGNUP_PATH}
      aria-disabled={isLoggingOut || undefined}
      className={className}
      onClick={leaveForSignUp}
    >
      {DEMO_TEXTS.createAccount}
    </Link>
  );
}
