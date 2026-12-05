import { describe, expect, it } from 'vitest';

import { parseReviewSearch } from './review';

/** Id of a post, as the API writes it. */
const POST_ID = '3f0a1b2c-0010-4d5e-9f60-718293a4b5c6';

describe('parseReviewSearch', () => {
  it('keeps the id of a post, whatever its case', () => {
    expect(parseReviewSearch({ publication: POST_ID })).toEqual({ publication: POST_ID });
    expect(parseReviewSearch({ publication: POST_ID.toUpperCase() })).toEqual({
      publication: POST_ID.toUpperCase(),
    });
  });

  it.each([
    [{}],
    [{ publication: '' }],
    [{ publication: 'inconnu' }],
    [{ publication: `${POST_ID}x` }],
    [{ publication: ` ${POST_ID}` }],
    [{ publication: 3 }],
    [{ publication: [POST_ID] }],
    [{ publication: null }],
  ])('leaves out anything but the id of a post: %j', (search) => {
    expect(parseReviewSearch(search)).toEqual({});
  });

  it('drops the other parameters', () => {
    expect(parseReviewSearch({ publication: POST_ID, vue: 'semaine' })).toEqual({
      publication: POST_ID,
    });
  });
});
