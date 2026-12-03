import { describe, expect, it } from 'vitest';

import { getErrorTrackingEnvironment } from './utils';

describe('getErrorTrackingEnvironment', () => {
  it('prefers the environment that is set', () => {
    expect(getErrorTrackingEnvironment({ configured: 'preview', mode: 'production' })).toBe(
      'preview',
    );
  });

  it('trims the environment that is set', () => {
    expect(getErrorTrackingEnvironment({ configured: ' preview ', mode: 'production' })).toBe(
      'preview',
    );
  });

  it.each([undefined, '', '   ', 42])('falls back to the mode for %j', (configured) => {
    expect(
      getErrorTrackingEnvironment({ configured: configured as string | undefined, mode: 'test' }),
    ).toBe('test');
  });

  it.each([
    { configured: undefined, mode: undefined },
    { configured: '', mode: ' ' },
  ])('gives nothing when neither is a name: $configured, $mode', (params) => {
    expect(getErrorTrackingEnvironment(params)).toBeUndefined();
  });

  it('gives nothing without parameters', () => {
    expect(getErrorTrackingEnvironment()).toBeUndefined();
  });
});
