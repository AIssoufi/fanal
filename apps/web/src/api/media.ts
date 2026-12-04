import { queryOptions } from '@tanstack/react-query';

import { ApiError } from './ApiError';
import { apiClient } from './client';
import { MEDIA_QUERY_KEY } from './constants';
import type {
  MediaListResponse,
  MediaResponse,
  UploadTargetResponse,
  UploadUrlRequest,
  UploadUrlResponse,
} from './types';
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

/**
 * Adds a media to the library and asks where its file goes (`POST /media/upload-url`): the API
 * checks the type and the size, then signs an address for 15 minutes.
 *
 * @param file Name, type and size in bytes of the file.
 * @returns The media, and where and how to send its file.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 422 `unsupported_type` on `mime_type`
 *   or `empty_file` and `too_large` on `size`, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function createUpload(file: UploadUrlRequest): Promise<UploadUrlResponse> {
  return readApiData<UploadUrlResponse>(await apiClient.POST('/media/upload-url', { body: file }));
}

/** Parameters of {@link sendMediaFile}. */
export interface SendMediaFileParams {
  /** Address, method and headers that the API signed. */
  upload: UploadTargetResponse;
  /** Content of the file. */
  file: Blob;
}

/**
 * Sends the content of a file to the address that the API signed. The address belongs to the
 * storage, R2 once T12e plugs it in, the API itself until then, and stays out of the OpenAPI
 * document: so this is the one call that goes through `fetch` rather than the typed client, with
 * the headers of the signature and no access token.
 *
 * @param params Where and how to send the file, and its content.
 * @throws {ApiError} When the storage refuses the file: 403 for an address expired or of another
 *   type or size, 400 for a file cut short.
 * @throws {TypeError} When the request cannot reach the storage.
 */
export async function sendMediaFile({ upload, file }: SendMediaFileParams): Promise<void> {
  const response = await fetch(upload.url, {
    method: upload.method,
    headers: upload.headers,
    body: file,
  });
  if (!response.ok) {
    throw new ApiError({ status: response.status });
  }
}

/**
 * Uploads a file of the computer to the library: asks the API where it goes, then sends it there.
 *
 * @param file File that the user chose or dropped.
 * @returns The media of the library, whose file is in place.
 * @throws {ApiError} When the API refuses the file, or the storage its content.
 * @throws {TypeError} When a request cannot reach the API or the storage.
 */
export async function uploadMedia(file: File): Promise<MediaResponse> {
  const { media, upload } = await createUpload({
    file_name: file.name,
    mime_type: file.type,
    size: file.size,
  });
  await sendMediaFile({ upload, file });
  return media;
}
