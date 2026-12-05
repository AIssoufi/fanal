import { z } from 'zod';

import { checkedText } from '../auth/schemas';
import { findNameIssue, stripBlanks } from '../auth/utils/rules';
import { ACCOUNT_NAME_ISSUE_MESSAGES, SIGNATURE_ISSUE_MESSAGES } from './constants/forms';
import { findSignatureIssue } from './utils/settings';
import { normalizeSlots } from './utils/slots';

/**
 * Form of the settings of an account, with the rules of the API: the name and the signature
 * leave without their surrounding blanks, the slots sorted, each once.
 */
export const accountSettingsSchema = z.object({
  name: checkedText({
    findIssue: findNameIssue,
    messages: ACCOUNT_NAME_ISSUE_MESSAGES,
  }).transform(stripBlanks),
  slots: z.array(z.string()).transform((slots) => normalizeSlots(slots)),
  signature: checkedText({
    findIssue: findSignatureIssue,
    messages: SIGNATURE_ISSUE_MESSAGES,
  }).transform(stripBlanks),
  requiresReview: z.boolean(),
});

/** Values that the settings form gives once valid, before they become the body of the API. */
export type AccountSettingsFormOutput = z.output<typeof accountSettingsSchema>;
