import { describe, expect, it } from 'vitest';

import { POST_STATUS_LABELS, POST_STATUSES } from './postStatuses';

describe('POST_STATUSES', () => {
  it('lists the states of the design system with their labels', () => {
    expect(POST_STATUSES).toEqual(['published', 'scheduled', 'draft', 'failed']);
    expect(POST_STATUSES.map((status) => POST_STATUS_LABELS[status])).toEqual([
      'Publiée',
      'Programmée',
      'Brouillon',
      'Échec',
    ]);
  });
});
