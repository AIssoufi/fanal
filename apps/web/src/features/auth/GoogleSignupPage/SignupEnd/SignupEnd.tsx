import { Callout } from '@fanal/ui';

import { AuthLink } from '../../AuthLink/AuthLink';
import { GOOGLE_SIGNUP_TEXTS } from '../constants';

/** Props of {@link SignupEnd}. */
export interface SignupEndProps {
  /** Why the step goes no further, such as an expired sign-up; renders nothing without one. */
  message?: string;
}

/**
 * Red callout of the step of the sign-up with Google when it can go no further, in place of its
 * form: the reason, then « Retour à la connexion », where the user signs in with Google again.
 */
export function SignupEnd({ message }: SignupEndProps) {
  return (
    <Callout message={message} tone="danger">
      <AuthLink to="/connexion">{GOOGLE_SIGNUP_TEXTS.backToLogin}</AuthLink>
    </Callout>
  );
}
