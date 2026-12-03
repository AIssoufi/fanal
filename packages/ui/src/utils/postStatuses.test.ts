import { describe, expect, it } from 'vitest';

import { POST_STATUSES } from '../constants/postStatuses';
import { isPostStatus } from './postStatuses';

describe('isPostStatus', () => {
  it.each(POST_STATUSES)('accepts "%s"', (status) => {
    expect(isPostStatus(status)).toBe(true);
  });

  it.each(['failed', 'pending_review', 'Publiée', '', 'toString', undefined, null, 0])(
    'rejects %j',
    (value) => {
      expect(isPostStatus(value)).toBe(false);
    },
  );
});
