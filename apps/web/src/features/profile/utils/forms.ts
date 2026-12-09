import type {
  PasswordChangeRequest,
  ProfileResponse,
  ProfileUpdateRequest,
} from '../../../api/types';
import type { PasswordChangeFormOutput, ProfileFormOutput } from '../schemas';
import { toUsableTimeZone } from '../../../utils/timeZones';
import type { ProfileFormValues } from '../types';

/**
 * Gives the values of the "Informations" card from the profile that the API answered.
 *
 * @param profile Profile of the user, possibly missing.
 * @returns The name, the address and the time zone: empty texts without a profile, and Paris for
 *   a time zone missing or unknown to the browser, which the menu could not show.
 */
export function toProfileFormValues(profile: ProfileResponse | undefined): ProfileFormValues {
  return {
    name: profile?.name ?? '',
    email: profile?.email ?? '',
    timeZone: toUsableTimeZone(profile?.time_zone),
  };
}

/**
 * Turns the valid values of the "Informations" card into the body of `PATCH /me`.
 *
 * @param values Values of the card once checked.
 * @returns The body, which sends the three values.
 */
export function toProfileUpdateRequest(values: ProfileFormOutput): ProfileUpdateRequest {
  return { name: values.name, email: values.email, time_zone: values.timeZone };
}

/**
 * Turns the valid values of the form of a new password into the body of `POST /me/password`.
 *
 * @param values Values of the form once checked.
 * @returns The body, without `current_password` for an account that chooses its first password.
 * @example toPasswordChangeRequest({ currentPassword: undefined, newPassword: 'Phare2027' })
 *   // { new_password: 'Phare2027' }
 */
export function toPasswordChangeRequest({
  currentPassword,
  newPassword,
}: PasswordChangeFormOutput): PasswordChangeRequest {
  if (currentPassword === undefined) {
    return { new_password: newPassword };
  }
  return { current_password: currentPassword, new_password: newPassword };
}

/** Parameters of {@link isSavedProfile}. */
export interface IsSavedProfileParams {
  /** Values of the card, as typed now. */
  values: ProfileFormValues;
  /** Values of the card when it was last saved, or `undefined` when it was not saved here. */
  savedValues: ProfileFormValues | undefined;
}

/**
 * Tells whether the card holds what it last saved, so that "Modifications enregistrées" stays
 * until the user types again, as in the Profile mockup.
 *
 * @param params The values typed and those saved.
 * @returns Whether every value is the one saved.
 */
export function isSavedProfile({ values, savedValues }: IsSavedProfileParams): boolean {
  if (!savedValues) {
    return false;
  }
  return (Object.keys(savedValues) as (keyof ProfileFormValues)[]).every(
    (field) => values[field] === savedValues[field],
  );
}
