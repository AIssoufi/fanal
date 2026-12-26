import type { IconName } from '@fanal/ui';

import type { DeletionResult } from '../../store/deletionResultStore';
import { LOGIN_TEXTS } from '../constants';

/** What the message shows for a result. */
interface DeletionResultContent {
  /** Icon before the texts. */
  icon: IconName;
  /** What happened. */
  title: string;
  /** What it changes, or what to do next. */
  text: string;
}

/** Icon and texts of each result, from the DeleteAccount mockup. */
export const DELETION_RESULT_CONTENTS: Record<DeletionResult, DeletionResultContent> = {
  deleted: {
    icon: 'check',
    title: LOGIN_TEXTS.accountDeletedTitle,
    text: LOGIN_TEXTS.accountDeletedText,
  },
  unconfirmed: {
    icon: 'info',
    title: LOGIN_TEXTS.unconfirmedDeletionTitle,
    text: LOGIN_TEXTS.unconfirmedDeletionText,
  },
};
