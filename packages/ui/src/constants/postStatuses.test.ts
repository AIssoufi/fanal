import { describe, expect, it } from 'vitest';

import {
  EVENT_STATUS_LABELS,
  EVENT_STATUSES,
  POST_STATUS_LABELS,
  POST_STATUSES,
} from './postStatuses';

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

describe('EVENT_STATUSES', () => {
  it('lists the states of the calendar, « À valider » after the drawn ones', () => {
    expect(EVENT_STATUSES).toEqual(['published', 'scheduled', 'draft', 'failed', 'pending_review']);
    expect(EVENT_STATUS_LABELS.pending_review).toBe('À valider');
  });
});
