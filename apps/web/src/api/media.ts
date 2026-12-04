import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { MEDIA_QUERY_KEY } from './constants';
import type { MediaListResponse, MediaResponse } from './types';
import { readApiData } from './utils';

/**
 * Reads the library of the workspace (`GET /media`): its images and videos, the last uploaded
 * first, with the address of each file.
 *
 * @returns The media of the workspace.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `no-workspace`, or a
 *   5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function listMedia(): Promise<MediaListResponse> {
  return readApiData<MediaListResponse>(await apiClient.GET('/media'));
}

/**
 * Query of the library of media of the workspace.
 *
 * @returns The options of the query, for `useQuery` or a route loader.
 */
export function mediaQueryOptions() {
  return queryOptions({ queryKey: MEDIA_QUERY_KEY, queryFn: listMedia });
}

/** Parameters of {@link describeMedia}. */
export interface DescribeMediaParams {
  /** Id of the media. */
  mediaId: string;
  /** Description for the people who cannot see the media; blank or `null` clears it. */
  altText: string | null;
}

/**
 * Changes the description of a media of the library (`PATCH /media/{media_id}`), which the
 * networks that allow it give to the screen readers.
 *
 * @param params The media and its new description.
 * @returns The media, changed.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `media-not-found` for a media of
 *   another workspace, 422 for a description over 1000 characters, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function describeMedia({
  mediaId,
  altText,
}: DescribeMediaParams): Promise<MediaResponse> {
  return readApiData<MediaResponse>(
    await apiClient.PATCH('/media/{media_id}', {
      params: { path: { media_id: mediaId } },
      body: { alt_text: altText },
    }),
  );
}
