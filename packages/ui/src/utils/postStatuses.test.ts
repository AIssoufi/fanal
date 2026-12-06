import { describe, expect, it } from 'vitest';

import { EVENT_STATUSES, PILL_STATUSES, POST_STATUSES } from '../constants/postStatuses';
import { isEventStatus, isPillStatus, isPostStatus } from './postStatuses';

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

describe('isEventStatus', () => {
  it.each(EVENT_STATUSES)('accepts "%s"', (status) => {
    expect(isEventStatus(status)).toBe(true);
  });

  it.each(['changes_requested', 'À valider', '', 'toString', undefined, null, 0, {}])(
    'rejects %j',
    (value) => {
      expect(isEventStatus(value)).toBe(false);
    },
  );
});
