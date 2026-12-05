import { describe, expect, it } from 'vitest';

import { searchMentions } from '../../api/mentions';
import { openTestSession } from '../../test/session';
import { MOCK_MENTIONS } from './constants';

describe('mentionHandlers', () => {
  it('lists the accounts of the Main mockup up to the limit', async () => {
    openTestSession();

    await expect(searchMentions({ query: '', limit: 20 })).resolves.toEqual({
      items: MOCK_MENTIONS,
    });
    await expect(searchMentions({ query: '', limit: 1 })).resolves.toEqual({
      items: MOCK_MENTIONS.slice(0, 1),
    });
  });

  it('searches the name or the handle', async () => {
    openTestSession();

    await expect(searchMentions({ query: 'garnier', limit: 6 })).resolves.toEqual({
      items: [{ name: 'Paul Garnier', handle: '@paulgarnier', network: 'linkedin' }],
    });
    await expect(searchMentions({ query: 'inconnu', limit: 6 })).resolves.toEqual({ items: [] });
  });

  it('refuses a limit out of range or a search too long', async () => {
    openTestSession();

    await expect(searchMentions({ query: '', limit: 0 })).rejects.toMatchObject({ status: 422 });
    await expect(searchMentions({ query: 'a'.repeat(101), limit: 6 })).rejects.toMatchObject({
      status: 422,
    });
  });

  it('answers 401 without a session', async () => {
    await expect(searchMentions({ query: '', limit: 6 })).rejects.toMatchObject({ status: 401 });
  });
});
