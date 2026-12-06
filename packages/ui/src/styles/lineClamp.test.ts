import { describe, expect, it } from 'vitest';

import { lineClamp } from './lineClamp';

describe('lineClamp', () => {
  it('cuts the text after the number of lines, in a vertical box', () => {
    expect(lineClamp(2)).toEqual({
      display: '-webkit-box',
      overflow: 'hidden',
      WebkitLineClamp: '2',
      WebkitBoxOrient: 'vertical',
    });
  });

  it('cuts a single line', () => {
    expect(lineClamp(1)).toMatchObject({ WebkitLineClamp: '1' });
  });

  it('takes a CSS variable, for a number of lines set at run time', () => {
    expect(lineClamp('var(--lines)')).toMatchObject({
      display: '-webkit-box',
      WebkitLineClamp: 'var(--lines)',
    });
  });

  it('trims a CSS value', () => {
    expect(lineClamp('  var(--lines) ')).toMatchObject({ WebkitLineClamp: 'var(--lines)' });
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'leaves the text whole for %s lines',
    (lines) => {
      expect(lineClamp(lines)).toEqual({});
    },
  );

  it.each(['', '   '])('leaves the text whole for the blank value "%s"', (lines) => {
    expect(lineClamp(lines)).toEqual({});
  });

  it('leaves the text whole for a value of another type', () => {
    expect(lineClamp(undefined as unknown as number)).toEqual({});
    expect(lineClamp(null as unknown as string)).toEqual({});
  });
});
