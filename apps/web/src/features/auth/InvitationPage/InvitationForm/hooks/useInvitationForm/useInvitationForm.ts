import { zodResolver } from '@hookform/resolvers/zod';
import { type Query, useQueryClient } from '@tanstack/react-query';
import { type BaseSyntheticEvent, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { ApiError } from '../../../../../../api/ApiError';
import { INVITATION_QUERY_KEY } from '../../../../../../api/constants';
import { getProblemCode } from '../../../../../../api/problems';
import { sessionStore } from '../../../../../../api/session/store';
import { acceptInvitation } from '../../../../../../api/team';
import type { SessionResponse } from '../../../../../../api/types';
import { composeDraftStore } from '../../../../../compose/store/composeDraftStore';
import { INVITATION_DEFAULT_VALUES } from '../../../../constants/forms';
import { AUTH_PROBLEM_CODES } from '../../../../constants/problems';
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
  /**
   * Called once the person joined the workspace and their session opened, with that session, to
   * leave the page and welcome them.
   */
  onAccepted?: (session: SessionResponse) => unknown;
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
  /**
   * Why the account of the address cannot join, which the page tells with what to do: it is a
   * member already, or it works in another workspace; `undefined` otherwise.
   */
  refusal: InvitationRefusal | undefined;
  /** Handler of the submit event of the form. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/** Refusal of an account that cannot join: a member already, or of another workspace. */
export type InvitationRefusal =
  typeof AUTH_PROBLEM_CODES.alreadyMember | typeof AUTH_PROBLEM_CODES.memberElsewhere;

/**
 * Tells why the account of an address cannot join, from the error of an acceptance.
 *
 * @param error Error of `acceptInvitation`, of any kind.
 * @returns `already-member` or `member-elsewhere`, or `undefined` for any other error.
 */
function toInvitationRefusal(error: unknown): InvitationRefusal | undefined {
  const code = error instanceof ApiError ? getProblemCode(error) : undefined;
  const isRefusal =
    code === AUTH_PROBLEM_CODES.alreadyMember || code === AUTH_PROBLEM_CODES.memberElsewhere;
  return isRefusal ? code : undefined;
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
 * account left in the cache of the tab are forgotten, then `onAccepted` runs with the session. A
 * link that no longer works calls `onInvalidLink`; an account that is a member already or works
 * in another workspace gives `refusal`; the other errors land on their field, or under the
 * button.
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
  const [refusal, setRefusal] = useState<InvitationRefusal>();

  const submit = form.handleSubmit(async (formValues) => {
    clearFormError();
    setRefusal(undefined);
    let session: SessionResponse;
    try {
      session = await acceptInvitation({
        token,
        body: toAcceptInvitationRequest({ values: formValues, hasAccount }),
      });
      sessionStore.getState().openSession({ response: session, remember: false });
    } catch (error) {
      const shouldTellDeadLink = isInvalidInvitationError(error) && onInvalidLink !== undefined;
      if (shouldTellDeadLink) {
        await onInvalidLink();
        return;
      }
      const accountRefusal = toInvitationRefusal(error);
      if (accountRefusal !== undefined) {
        setRefusal(accountRefusal);
        return;
      }
      showErrors(getInvitationErrors(error));
      return;
    }
    queryClient.removeQueries({ predicate: isOtherThanInvitation });
    composeDraftStore.getState().clearDraft();
    await onAccepted?.(session);
  });

  return {
    form,
    blocker: getInvitationBlocker({ values, hasAccount }),
    passwordChecks: getPasswordChecks(values.password),
    formError,
    refusal,
    submit,
  };
}
