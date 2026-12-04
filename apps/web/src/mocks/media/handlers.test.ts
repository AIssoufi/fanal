import { describe, expect, it } from 'vitest';

import { ApiError } from '../../api/ApiError';
import { describeMedia, listMedia } from '../../api/media';
import { getProblemCode } from '../../api/problems';
import { openTestSession } from '../../test/session';
import { mockAuthState } from '../auth/state';
import { MOCK_ALT_TEXT_MAX_LENGTH, MOCK_MEDIA_SEEDS } from './constants';

/** Id of the photo of the oven, without description. */
const OVEN_ID = MOCK_MEDIA_SEEDS[1]?.id ?? '';

/**
 * Changes the workspace of the demo account, as another workspace or role would be.
 *
 * @param changes New id or role of the workspace.
 */
function changeWorkspace(changes: { id?: string; role?: 'viewer' }) {
  const [account] = mockAuthState.accounts;
  if (account) {
    account.workspace = { ...account.workspace, ...changes };
  }
}

describe('mediaHandlers', () => {
  it('lists the library of Maison Lumen of the MediaPicker mockup', async () => {
    openTestSession();

    const { items } = await listMedia();

    expect(items.map(({ kind }) => kind)).toEqual([
      'image',
      'image',
      'image',
      'video',
      'image',
      'image',
      'image',
      'image',
    ]);
  });

  it('lists no media for another workspace', async () => {
    openTestSession();
    changeWorkspace({ id: 'autre-espace' });

    await expect(listMedia()).resolves.toEqual({ items: [] });
  });

  it('answers 401 without a session', async () => {
    await expect(listMedia()).rejects.toMatchObject({ status: 401 });
    await expect(describeMedia({ mediaId: OVEN_ID, altText: 'Le four' })).rejects.toMatchObject({
      status: 401,
    });
  });

  it('keeps a description for the next reads', async () => {
    openTestSession();

    await describeMedia({ mediaId: OVEN_ID, altText: 'Le four allumé' });

    const { items } = await listMedia();
    expect(items.find(({ id }) => id === OVEN_ID)?.alt_text).toBe('Le four allumé');
  });

  it('refuses a viewer', async () => {
    openTestSession();
    changeWorkspace({ role: 'viewer' });

    const error = await describeMedia({ mediaId: OVEN_ID, altText: 'Le four' }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(getProblemCode(error as ApiError)).toBe('role-not-allowed');
  });

  it('hides the media from another workspace', async () => {
    openTestSession();
    changeWorkspace({ id: 'autre-espace' });

    await expect(describeMedia({ mediaId: OVEN_ID, altText: 'Le four' })).rejects.toMatchObject({
      status: 404,
    });
  });

  it('refuses a description too long', async () => {
    openTestSession();

    await expect(
      describeMedia({ mediaId: OVEN_ID, altText: 'a'.repeat(MOCK_ALT_TEXT_MAX_LENGTH + 1) }),
    ).rejects.toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'alt_text', code: 'string_too_long' }] },
    });
  });
});
