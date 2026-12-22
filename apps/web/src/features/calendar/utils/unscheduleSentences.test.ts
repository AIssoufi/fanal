import { describe, expect, it } from 'vitest';

import { NO_BREAK_SPACE } from '../constants/moveTexts';
import { describeUnscheduling } from './unscheduleSentences';

/** « Portrait de verrier », on Thursday 3 December 2026 at noon in Paris. */
const PORTRAIT = {
  title: 'Portrait de verrier',
  scheduled_at: '2026-12-03T11:00:00Z',
  repeat_rule: null,
};

/** Where and when the tests read the sentence. */
const CONTEXT = { timeZone: 'Europe/Paris', today: '2026-12-03' };

/**
 * Writes the description of a post with plain spaces.
 *
 * @param change What differs from {@link PORTRAIT}.
 * @returns The description.
 */
function describePost(
  change: Partial<Parameters<typeof describeUnscheduling>[0]['post']> = {},
): string {
  return describeUnscheduling({ post: { ...PORTRAIT, ...change }, ...CONTEXT }).replaceAll(
    NO_BREAK_SPACE,
    ' ',
  );
}

describe('describeUnscheduling', () => {
  it('writes the sentence of the decision', () => {
    expect(describePost()).toBe(
      '« Portrait de verrier » ne partira pas le jeudi 3 décembre à 12 h 00 et reviendra dans les ' +
        'brouillons. Pour la programmer de nouveau, vous devrez la soumettre pour validation.',
    );
  });

  it.each(['', '   ', null])('names a post titled %j « Cette publication »', (title) => {
    expect(describePost({ title })).toMatch(
      /^Cette publication ne partira pas le jeudi 3 décembre à 12 h 00 et reviendra/u,
    );
  });

  it('ends with the rest of the series for a daily post', () => {
    expect(describePost({ repeat_rule: 'daily' })).toMatch(
      /pour validation\. Les suivantes ne partiront pas non plus\.$/u,
    );
  });

  it('adds the year when it is not the current one', () => {
    expect(describePost({ scheduled_at: '2027-01-14T11:00:00Z' })).toContain(
      'le jeudi 14 janvier 2027 à 12 h 00',
    );
  });

  it.each([null, 'demain'])('leaves the moment out for the date %j', (scheduledAt) => {
    expect(describePost({ scheduled_at: scheduledAt })).toMatch(
      /^« Portrait de verrier » ne partira pas et reviendra dans les brouillons\./u,
    );
  });

  it('keeps the quotes with the title', () => {
    expect(describeUnscheduling({ post: PORTRAIT, ...CONTEXT })).toContain(
      `«${NO_BREAK_SPACE}Portrait de verrier${NO_BREAK_SPACE}»`,
    );
  });
});
