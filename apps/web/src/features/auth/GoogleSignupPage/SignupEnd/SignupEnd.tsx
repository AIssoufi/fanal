import { Callout } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { calloutLink } from '../../../../styles/links.css';
import { GOOGLE_SIGNUP_TEXTS } from '../constants';

/** Props of {@link SignupEnd}. */
export interface SignupEndProps {
  /** Why the step goes no further, such as an expired sign-up; renders nothing without one. */
  message?: string;
}

/**
 * Red callout of the step of the sign-up with Google when it can go no further, in place of its
 * form: the reason, then « Retour à la connexion », where the user signs in with Google again.
 * The link takes the color of the callout and a touch target of 44 px, as in the SignupGoogle
 * mockup.
 */
export function SignupEnd({ message }: SignupEndProps) {
  return (
    <Callout message={message} tone="danger">
      <Link to="/connexion" className={calloutLink}>
        {GOOGLE_SIGNUP_TEXTS.backToLogin}
      </Link>
    </Callout>
  );
}
