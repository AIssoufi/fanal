import { useEffect } from 'react';

import type { PublishIssueField, PublishIssues } from '../../../utils/publishing';
import { FOCUSABLE_SELECTOR, ISSUE_FIELD_ORDER } from './constants';

/** Parameters of {@link useFocusFirstIssue}. */
export interface UseFocusFirstIssueParams {
  /** What the last try found missing, by field; a new object for each try. */
  issues: PublishIssues;
  /** Id of the element of each field: the group of the chips, the text area, the date field. */
  fieldIds: Readonly<Record<PublishIssueField, string>>;
}

/**
 * Moves the focus to the first field that lacks something, in the order of the page, once a try
 * to send the post fails: a keyboard or screen reader user lands on the error to correct. For a
 * group, such as the chips of "Publier sur", its first control takes the focus.
 *
 * @param params What the try found missing and the ids of the fields.
 */
export function useFocusFirstIssue({ issues, fieldIds }: UseFocusFirstIssueParams): void {
  useEffect(() => {
    const field = ISSUE_FIELD_ORDER.find((name) => issues[name] !== undefined);
    if (!field) {
      return;
    }
    const element = document.getElementById(fieldIds[field]);
    const target = element?.matches(FOCUSABLE_SELECTOR)
      ? element
      : element?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    target?.focus();
  }, [issues, fieldIds]);
}
