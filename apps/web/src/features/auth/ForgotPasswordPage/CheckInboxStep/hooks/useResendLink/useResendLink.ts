import { useMutation } from '@tanstack/react-query';

import { requestPasswordReset } from '../../../../../../api/auth';
import { getResetRequestErrors } from '../../../../utils/resetErrors';

/** Parameters of {@link useResendLink}. */
export interface UseResendLinkParams {
  /** Address of the request, sent again as it was. */
  email?: string;
}

/** What {@link useResendLink} gives to "Vérifiez votre boîte mail". */
export interface ResendLink {
  /** Asks for a new link for the address; does nothing while one is on its way. */
  resend: () => void;
  /** Whether the last new request succeeded, which turns the button into "Lien renvoyé". */
  isResent: boolean;
  /** Whether a new request is on its way. */
  isSending: boolean;
  /** Why the last new request failed, such as too many requests, or `undefined`. */
  error: string | undefined;
}

/**
 * Sends the request for a password reset link again, for "Renvoyer le lien" of the ForgotPassword
 * mockup, through a mutation of the data layer. A new request replaces the previous link. Each
 * press asks again, and the API refuses past three requests an hour for an address.
 *
 * @param params The address of the request.
 * @returns How to resend, and the state of the last new request.
 */
export function useResendLink({ email = '' }: UseResendLinkParams = {}): ResendLink {
  const { mutate, isSuccess, isPending, error } = useMutation({
    mutationFn: () => requestPasswordReset({ email }),
  });

  const resend = () => {
    if (!isPending) {
      mutate();
    }
  };

  const hasFailed = error !== null;
  return {
    resend,
    isResent: isSuccess,
    isSending: isPending,
    error: hasFailed ? getResetRequestErrors(error)[0]?.message : undefined,
  };
}
