import type { PublishIssueField } from '../../../utils/publishing';

/** Fields that may lack something, in the order of the page: the first one takes the focus. */
export const ISSUE_FIELD_ORDER: readonly PublishIssueField[] = [
  'account_ids',
  'body',
  'media',
  'thread',
  'scheduled_at',
];

/** Controls that may take the focus inside a field, such as the chips of "Publier sur". */
export const FOCUSABLE_SELECTOR = 'button:not(:disabled), input:not(:disabled), textarea';
