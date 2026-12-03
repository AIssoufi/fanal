import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { ExpiredSession } from '../../../../../api/session/types';
import { type LoginForm, useLoginForm } from '../../../hooks/useLoginForm/useLoginForm';
import { toReconnectValues } from '../../utils';

/** Parameters of {@link useReconnectForm}. */
export interface UseReconnectFormParams {
  /** Session that expired, whose user signs in again; nothing while the dialog is closed. */
  expiredSession?: ExpiredSession | null;
}

/**
 * State and sending of the form of the session expired dialog: the sign-in form, opened on the
 * address and the choice to stay signed in of the expired session. Each time a session expires,
 * or the dialog closes, the form starts again, without the password nor the error of before, and
 * the focus goes to the password. Once signed in again, the reads of the page run again, since
 * those sent after the expiry failed.
 *
 * @param params The session that expired.
 * @returns The form, its error and its submit handler.
 */
export function useReconnectForm({ expiredSession }: UseReconnectFormParams = {}): LoginForm {
  const queryClient = useQueryClient();
  const loginForm = useLoginForm({
    defaultValues: toReconnectValues(expiredSession),
    onSignedIn: () => queryClient.invalidateQueries(),
  });
  const { form, clearFormError } = loginForm;

  useEffect(() => {
    // Keeping the references of the fields lets the focus reach the password at once.
    form.reset(toReconnectValues(expiredSession), { keepFieldsRef: true });
    clearFormError();
    if (expiredSession) {
      form.setFocus('password');
    }
  }, [expiredSession, form, clearFormError]);

  return loginForm;
}
