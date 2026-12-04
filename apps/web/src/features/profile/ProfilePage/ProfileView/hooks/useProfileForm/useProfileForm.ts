import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type BaseSyntheticEvent, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { PROFILE_QUERY_KEY } from '../../../../../../api/constants';
import { updateProfile } from '../../../../../../api/profile';
import { sessionStore } from '../../../../../../api/session/store';
import type { ProfileResponse } from '../../../../../../api/types';
import { useSubmitErrors } from '../../../../../auth/hooks/useSubmitErrors/useSubmitErrors';
import { profileSchema, type ProfileFormOutput } from '../../../../schemas';
import type { ProfileFormValues } from '../../../../types';
import { getProfileErrors } from '../../../../utils/errors';
import {
  isSavedProfile,
  toProfileFormValues,
  toProfileUpdateRequest,
} from '../../../../utils/forms';

/** Parameters of {@link useProfileForm}. */
export interface UseProfileFormParams {
  /** Profile that the page loaded, which fills the card when it opens. */
  profile?: ProfileResponse;
}

/** What {@link useProfileForm} gives to the profile page. */
export interface ProfileForm {
  /** Form of React Hook Form, whose fields the "Informations" card registers. */
  form: UseFormReturn<ProfileFormValues, unknown, ProfileFormOutput>;
  /** Whether the card holds what it just saved, to show "Modifications enregistrées". */
  isSaved: boolean;
  /** Error of the whole card, such as a lost network, or `undefined`. */
  formError: string | undefined;
  /** Handler of the submit event of the card, from its "Enregistrer" button. */
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
}

/**
 * State and sending of the "Informations" card of the profile: the name, the address and the time
 * zone, checked with the rules of the API, then sent together. Once saved, the card shows the
 * values as the API stored them, the cache keeps the new profile, the navigation the new name,
 * and "Modifications enregistrées" stays until the user types again. The errors of the API land on
 * their field, such as a taken address, or under the card.
 *
 * The card fills once, from the profile it opens with: a later read of the profile leaves what the
 * user types.
 *
 * @param params The profile that the page loaded.
 * @returns The form, its state and its submit handler.
 */
export function useProfileForm({ profile }: UseProfileFormParams = {}): ProfileForm {
  const queryClient = useQueryClient();
  const form = useForm<ProfileFormValues, unknown, ProfileFormOutput>({
    resolver: zodResolver(profileSchema),
    defaultValues: toProfileFormValues(profile),
  });
  const typedValues = useWatch({ control: form.control });
  const values: ProfileFormValues = { ...toProfileFormValues(undefined), ...typedValues };
  const [savedValues, setSavedValues] = useState<ProfileFormValues>();
  const { formError, clearFormError, showErrors } = useSubmitErrors({ setError: form.setError });
  const { mutateAsync } = useMutation({ mutationFn: updateProfile });

  const submit = form.handleSubmit(async (formValues) => {
    clearFormError();
    let saved: ProfileResponse;
    try {
      saved = await mutateAsync(toProfileUpdateRequest(formValues));
    } catch (error) {
      showErrors(getProfileErrors(error));
      return;
    }
    queryClient.setQueryData(PROFILE_QUERY_KEY, saved);
    sessionStore.getState().updateUser({ name: saved.name, email: saved.email });
    const savedFormValues = toProfileFormValues(saved);
    form.reset(savedFormValues);
    setSavedValues(savedFormValues);
  });

  return { form, isSaved: isSavedProfile({ values, savedValues }), formError, submit };
}
