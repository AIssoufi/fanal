import { describe, expect, it } from 'vitest';

import { formatEventMeta } from './utils';

describe('formatEventMeta', () => {
  it('writes the time, then the state in full', () => {
    expect(formatEventMeta({ time: '09:30', status: 'published' })).toBe('09:30 · Publiée');
    expect(formatEventMeta({ time: '12:00', status: 'scheduled' })).toBe('12:00 · Programmée');
    expect(formatEventMeta({ time: '10:00', status: 'pending_review' })).toBe('10:00 · À valider');
  });

  it('trims the time', () => {
    expect(formatEventMeta({ time: ' 17:30 ', status: 'draft' })).toBe('17:30 · Brouillon');
  });

  it.each([undefined, null, '', '   ', 930, {}])(
    'writes the state alone for the time %j',
    (time) => {
      expect(formatEventMeta({ time, status: 'draft' })).toBe('Brouillon');
    },
  );
});
