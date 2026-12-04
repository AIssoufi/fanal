import { zodResolver } from '@hookform/resolvers/zod';
import { type Query, useQueryClient } from '@tanstack/react-query';
import type { BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { INVITATION_QUERY_KEY } from '../../../../../../api/constants';
import { sessionStore } from '../../../../../../api/session/store';
import { acceptInvitation } from '../../../../../../api/team';
import { composeDraftStore } from '../../../../../compose/store/composeDraftStore';
import { INVITATION_DEFAULT_VALUES } from '../../../../constants/forms';
import { useSubmitErrors } from '../../../../hooks/useSubmitErrors/useSubmitErrors';
import { accountMemberSchema, newMemberSchema } from '../../../../schemas';
import type { InvitationFormValues, PasswordCheck } from '../../../../types';
import {
  getInvitationBlocker,
  getInvitationErrors,
  isInvalidInvitationError,
  toAcceptInvitationRequest,
} from '../../../../utils/invitation';
import { getPasswordChecks } from '../../../../utils/rules';

/** Parameters of {@link useInvitationForm}. */
export interface UseInvitationFormParams {
  /** Token of the link, from the `jeton` parameter of the page. */
  token?: string;
  /**
   * Whether the address has an account, which then gives its password alone.
   *
   * @default false
   */
  hasAccount?: boolean;
  /** Called once the person joined the workspace and their session opened, to leave the page. */
  onAccepted?: () => unknown;
  /**
   * Called when the API refuses the link, to tell that it no longer works. Without it, the form
   * tells it under its button.
   */
  onInvalidLink?: () => unknown;
}

/** What {@link useInvitationForm} gives to the form of the page of an invitation. */
export interface InvitationForm {
  /** Form of React Hook Form, whose fields the page registers. */
  form: UseFormReturn<InvitationFormValues>;
  /** What keeps the form from being sent, as the Signup mockup tells it, or `undefined`. */
  blocker: string | undefined;
  /** Rules of a new password, met or not, for the checklist under the field. */
  passwordChecks: PasswordCheck[];
  /** Error of the whole form, such as a lost network, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * Tells whether a query belongs to another page than the one of the invitation.
 *
 * @param query Query of the cache.
 * @returns Whether it is not the query of an invitation.
 */
function isOtherThanInvitation(query: Query): boolean {
  return query.queryKey[0] !== INVITATION_QUERY_KEY;
}

/**
 * State and sending of the form of an invitation. As the Signup mockup, the button waits until
 * every rule is met and tells what is missing: a name, a new password with its rules and the
 * terms for a new address, the password alone for the address of an account. Once accepted, the
 * session of the new member opens, as a sign-in without "Rester connecté"; the data that another
 * account left in the cache of the tab are forgotten, then `onAccepted` runs. A link that no
 * longer works calls `onInvalidLink`; the other errors land on their field, or under the button.
 *
 * @param params The token of the link, the kind of address, and what to do once accepted or
 *   refused.
 * @returns The form, its state and its submit handler.
 */
export function useInvitationForm({
  token = '',
  hasAccount = false,
  onAccepted,
  onInvalidLink,
}: UseInvitationFormParams = {}): InvitationForm {
  const queryClient = useQueryClient();
  const form = useForm<InvitationFormValues>({
    resolver: zodResolver(hasAccount ? accountMemberSchema : newMemberSchema),
    defaultValues: INVITATION_DEFAULT_VALUES,
  });
  const typedValues = useWatch({ control: form.control });
  const values: InvitationFormValues = { ...INVITATION_DEFAULT_VALUES, ...typedValues };
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });

  const submit = form.handleSubmit(async (formValues) => {
    clearFormError();
    try {
      const response = await acceptInvitation({
        token,
        body: toAcceptInvitationRequest({ values: formValues, hasAccount }),
      });
      sessionStore.getState().openSession({ response, remember: false });
    } catch (error) {
      const shouldTellDeadLink = isInvalidInvitationError(error) && onInvalidLink !== undefined;
      if (shouldTellDeadLink) {
        await onInvalidLink();
        return;
      }
      showErrors(getInvitationErrors(error));
      return;
    }
    queryClient.removeQueries({ predicate: isOtherThanInvitation });
    composeDraftStore.getState().clearDraft();
    await onAccepted?.();
  });

  return {
    form,
    blocker: getInvitationBlocker({ values, hasAccount }),
    passwordChecks: getPasswordChecks(values.password),
    formError,
    submit,
  };
}
