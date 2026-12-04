import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_MEDIA_PROBLEMS } from './constants';
import { mockMediaState } from './state';
import { findMockMedia, listMockMedia, readMockAltText } from './utils';

/**
 * Mocks of the `/media` routes, which behave as the API for the workspace of the access token:
 * Maison Lumen holds the library of the MediaPicker mockup, any other workspace none. A missing
 * or unknown token answers 401, and a viewer cannot describe a media.
 */
export const mediaHandlers = [
  http.get(apiUrl('/media'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const isDemoWorkspace = caller.account.workspace.id === MOCK_WORKSPACE_ID;
    return HttpResponse.json({ items: isDemoWorkspace ? listMockMedia(mockMediaState) : [] });
  }),

  http.patch(apiUrl('/media/{media_id}'), async ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
    if (workspace.role === 'viewer') {
      return problemResponse({ problem: MOCK_MEDIA_PROBLEMS.roleNotAllowed });
    }
    const isDemoWorkspace = workspace.id === MOCK_WORKSPACE_ID;
    const media = isDemoWorkspace
      ? findMockMedia({ mediaId: params.media_id, state: mockMediaState })
      : undefined;
    if (!media) {
      return problemResponse({ problem: MOCK_MEDIA_PROBLEMS.mediaNotFound });
    }
    const reading = readMockAltText(await readJson(request));
    if (reading.issue) {
      return problemResponse({
        problem: MOCK_MEDIA_PROBLEMS.invalidRequest,
        errors: [reading.issue],
      });
    }
    mockMediaState.altTexts.set(media.id, reading.altText);
    return HttpResponse.json({ ...media, alt_text: reading.altText });
  }),
];
