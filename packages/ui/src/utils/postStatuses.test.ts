import { describe, expect, it } from 'vitest';

import { PILL_STATUSES, POST_STATUSES } from '../constants/postStatuses';
import { isPillStatus, isPostStatus } from './postStatuses';

describe('isPostStatus', () => {
  it.each(POST_STATUSES)('accepts "%s"', (status) => {
    expect(isPostStatus(status)).toBe(true);
  });

  it.each(['pending_review', 'changes_requested', 'Publiée', '', 'toString', undefined, null, 0])(
    'rejects %j',
    (value) => {
      expect(isPostStatus(value)).toBe(false);
    },
  );
});

describe('isPillStatus', () => {
  it.each(PILL_STATUSES)('accepts "%s"', (status) => {
    expect(isPillStatus(status)).toBe(true);
  });

  it.each(['À valider', 'pending', '', 'toString', 'hasOwnProperty', undefined, null, 0, {}])(
    'rejects %j',
    (value) => {
      expect(isPillStatus(value)).toBe(false);
    },
  );
});
