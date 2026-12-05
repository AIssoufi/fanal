import { describe, expect, it } from 'vitest';

import { formatMentionMeta } from './utils';

describe('formatMentionMeta', () => {
  it('writes the handle, then the network, as the Main mockup does', () => {
    expect(formatMentionMeta({ handle: '@villedelyon', network: 'x' })).toBe('@villedelyon · X');
    expect(formatMentionMeta({ handle: '@paulgarnier', network: 'linkedin' })).toBe(
      '@paulgarnier · LinkedIn',
    );
  });

  it('writes the handle alone for a network that this version does not know', () => {
    expect(formatMentionMeta({ handle: '@lumen', network: 'mastodon' as 'x' })).toBe('@lumen');
  });

  it('writes the network alone without a handle, and nothing without an account', () => {
    expect(formatMentionMeta({ handle: '', network: 'x' })).toBe('X');
    expect(formatMentionMeta()).toBe('');
    expect(formatMentionMeta(undefined)).toBe('');
  });
});
