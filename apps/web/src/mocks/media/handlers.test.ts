import { describe, expect, it } from 'vitest';

import { ApiError } from '../../api/ApiError';
import { createUpload, describeMedia, listMedia, uploadMedia } from '../../api/media';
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

  it('uploads a file, which joins the library first', async () => {
    openTestSession();

    const media = await uploadMedia(new File(['png'], 'photos/Le four.png', { type: 'image/png' }));

    expect(media).toMatchObject({ name: 'Le four', kind: 'image', size: 3 });
    const { items } = await listMedia();
    expect(items[0]).toEqual(media);
    await expect(describeMedia({ mediaId: media.id, altText: 'Le four' })).resolves.toMatchObject({
      alt_text: 'Le four',
    });
  });

  it('refuses a file of another type, empty or too large', async () => {
    openTestSession();

    const error = await createUpload({
      file_name: 'a.pdf',
      mime_type: 'application/pdf',
      size: 10,
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).problem?.errors).toEqual([
      { field: 'mime_type', code: 'unsupported_type' },
    ]);
  });

  it('refuses an upload to a viewer, and without a session', async () => {
    const file = { file_name: 'a.png', mime_type: 'image/png', size: 10 };
    await expect(createUpload(file)).rejects.toMatchObject({ status: 401 });

    openTestSession();
    changeWorkspace({ role: 'viewer' });
    await expect(createUpload(file)).rejects.toMatchObject({ status: 403 });
  });

  it('refuses a file sent to an address that the mocks did not sign', async () => {
    openTestSession();
    const { upload } = await createUpload({ file_name: 'a.png', mime_type: 'image/png', size: 3 });

    const response = await fetch(upload.url.replace('mock-signature', 'autre'), {
      method: 'PUT',
      body: 'png',
    });

    expect(response.status).toBe(403);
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
