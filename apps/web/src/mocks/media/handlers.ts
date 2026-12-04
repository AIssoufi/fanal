import { http, HttpResponse } from 'msw/http';

import { API_BASE_URL } from '../../api/baseUrl';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_FILES_PATH, MOCK_MEDIA_PROBLEMS, MOCK_UPLOAD_SIGNATURE } from './constants';
import { mockMediaState } from './state';
import { addMockUpload, readMockUpload } from './uploading';
import { findMockMedia, listMockMedia, readMockAltText } from './utils';

/**
 * Mocks of the `/media` routes, which behave as the API for the workspace of the access token:
 * Maison Lumen holds the library of the MediaPicker mockup, with the media uploaded through the
 * mocks, any other workspace none. A missing or unknown token answers 401, and a viewer can
 * neither upload nor describe a media. The storage that the API stands in for takes the files
 * sent to the addresses that the mocks sign, and keeps nothing of them.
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

  http.post(apiUrl('/media/upload-url'), async ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
    if (workspace.role === 'viewer') {
      return problemResponse({ problem: MOCK_MEDIA_PROBLEMS.roleNotAllowed });
    }
    const reading = readMockUpload(await readJson(request));
    if (reading.issues) {
      return problemResponse({
        problem: MOCK_MEDIA_PROBLEMS.invalidRequest,
        errors: reading.issues,
      });
    }
    const answer = addMockUpload({
      request: reading.request,
      workspaceId: workspace.id,
      state: mockMediaState,
      now: Date.now(),
    });
    return HttpResponse.json(answer, { status: 201 });
  }),

  http.put(`${API_BASE_URL}${MOCK_FILES_PATH}/*`, ({ request }) => {
    const isSigned = new URL(request.url).searchParams.get('signature') === MOCK_UPLOAD_SIGNATURE;
    if (!isSigned) {
      return problemResponse({ problem: MOCK_MEDIA_PROBLEMS.invalidUploadUrl });
    }
    return new HttpResponse(null, { status: 204 });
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
