import type { SignUpRequest } from '../../../api/types';
import { SIGNUP_FIELD_ORDER } from '../constants/forms';
import { signupSchema, type SignupFormOutput } from '../schemas';
import type { SignupFormValues } from '../types';

/**
 * Tells what keeps the sign-up form from being sent, as the line under the disabled button of the
 * Signup mockup: the first field that breaks a rule, in the order of the mockup (the names, the
 * address, the password, then the terms).
 *
 * @param values Values of the form as typed.
 * @returns The message of the first broken rule, or `undefined` when the form can be sent.
 * @example getSignupBlocker(SIGNUP_DEFAULT_VALUES) // "Renseignez votre nom et celui de votre marque."
 */
export function getSignupBlocker(values: SignupFormValues): string | undefined {
  const result = signupSchema.safeParse(values);
  if (result.success) {
    return undefined;
  }
  const { issues } = result.error;
  const blockingField = SIGNUP_FIELD_ORDER.find((field) =>
    issues.some((issue) => issue.path[0] === field),
  );
  return issues.find((issue) => issue.path[0] === blockingField)?.message;
}

/**
 * Turns the valid values of the sign-up form into the body of `POST /auth/signup`. The box of the
 * terms stays in the form: the API does not receive it.
 *
 * @param values Values that the schema of the form gave.
 * @returns The body to send.
 */
export function toSignUpRequest({
  name,
  email,
  password,
  workspaceName,
}: SignupFormOutput): SignUpRequest {
  return { name, email, password, workspace_name: workspaceName };
}
