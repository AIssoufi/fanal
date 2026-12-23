import { z } from 'zod';

import { NEW_EMAIL_ISSUE_MESSAGES } from '../auth/constants/messages';
import { checkedText } from '../auth/schemas';
import {
  findLoginPasswordIssue,
  findNameIssue,
  findNewEmailIssue,
  findNewPasswordIssue,
  stripBlanks,
} from '../auth/utils/rules';
import { DELETION_PASSWORD_ISSUE_MESSAGES } from './constants/deletion';
import {
  CURRENT_PASSWORD_ISSUE_MESSAGES,
  PROFILE_NAME_ISSUE_MESSAGES,
  PROFILE_NEW_PASSWORD_ISSUE_MESSAGES,
} from './constants/messages';

/**
 * "Informations" card of the profile, with the rules of the API: the name and the address leave
 * without their surrounding blanks; the time zone comes from the menu.
 */
export const profileSchema = z.object({
  name: checkedText({
    findIssue: findNameIssue,
    messages: PROFILE_NAME_ISSUE_MESSAGES,
  }).transform(stripBlanks),
  email: checkedText({
    findIssue: findNewEmailIssue,
    messages: NEW_EMAIL_ISSUE_MESSAGES,
  }).transform(stripBlanks),
  timeZone: z.string(),
});

/** Values that the "Informations" card gives once valid, before they become the body of the API. */
export type ProfileFormOutput = z.output<typeof profileSchema>;

/**
 * Form of a new password of the profile: the current password, typed, and a new one that follows
 * the rules of the API.
 */
export const passwordChangeSchema = z.object({
  currentPassword: checkedText({
    findIssue: findLoginPasswordIssue,
    messages: CURRENT_PASSWORD_ISSUE_MESSAGES,
  }),
  newPassword: checkedText({
    findIssue: findNewPasswordIssue,
    messages: PROFILE_NEW_PASSWORD_ISSUE_MESSAGES,
  }),
});

/**
 * Form of the first password of an account without one, created with Google: a new password that
 * follows the rules of the API. The form shows no current password, so it leaves the profile
 * without it.
 */
export const passwordChoiceSchema = passwordChangeSchema.extend({
  currentPassword: z.string().transform(() => undefined),
});

/**
 * Values that the form of a new password gives once valid: without a current password for an
 * account that chooses its first one.
 */
export type PasswordChangeFormOutput =
  z.output<typeof passwordChangeSchema> | z.output<typeof passwordChoiceSchema>;

/** Confirmation of the deletion of the account by its password, typed. */
export const accountDeletionSchema = z.object({
  password: checkedText({
    findIssue: findLoginPasswordIssue,
    messages: DELETION_PASSWORD_ISSUE_MESSAGES,
  }),
});
