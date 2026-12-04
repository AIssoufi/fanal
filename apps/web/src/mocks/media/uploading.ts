import { API_BASE_URL } from '../../api/baseUrl';
import type { ProblemIssue, UploadUrlResponse } from '../../api/types';
import {
  MOCK_FILES_PATH,
  MOCK_MAX_SIZES,
  MOCK_MEDIA_NAME_MAX_LENGTH,
  MOCK_UPLOAD_LIFETIME_MS,
  MOCK_UPLOAD_SIGNATURE,
  MOCK_UPLOAD_TYPES,
} from './constants';
import type { MockMediaSeed, MockMediaState, MockUploadRequest } from './types';
import { toMockMedia } from './utils';

/** What {@link readMockUpload} reads from a body: the file, or the issues of a 422. */
export type MockUploadReading =
  { request: MockUploadRequest; issues?: never } | { request?: never; issues: ProblemIssue[] };

/**
 * Tells whether a value is a plain object, such as the JSON body of a request.
 *
 * @param value Any value.
 * @returns Whether it is an object that is not an array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads the file of `POST /media/upload-url` as the API does: its type whatever its case and its
 * blanks, one of the types the API takes, and a size above zero and within the largest file of
 * its kind.
 *
 * @param body JSON body of the request, of any shape.
 * @returns The file, or the issues of a body that the API refuses.
 * @example readMockUpload({ file_name: 'four.png', mime_type: 'IMAGE/PNG', size: 2048 })
 */
export function readMockUpload(body: unknown): MockUploadReading {
  if (!isRecord(body)) {
    return { issues: [{ field: 'body', code: 'model_attributes_type' }] };
  }
  const { file_name: fileName, mime_type: rawType, size } = body;
  const hasFields =
    typeof fileName === 'string' && typeof rawType === 'string' && Number.isInteger(size);
  if (!hasFields) {
    return { issues: [{ field: 'body', code: 'missing' }] };
  }
  const mimeType = rawType.trim().toLowerCase();
  const type = Object.hasOwn(MOCK_UPLOAD_TYPES, mimeType) ? MOCK_UPLOAD_TYPES[mimeType] : undefined;
  if (!type) {
    return { issues: [{ field: 'mime_type', code: 'unsupported_type' }] };
  }
  const bytes = Number(size);
  if (bytes <= 0) {
    return { issues: [{ field: 'size', code: 'empty_file' }] };
  }
  if (bytes > MOCK_MAX_SIZES[type.kind]) {
    return { issues: [{ field: 'size', code: 'too_large' }] };
  }
  return { request: { fileName, mimeType, size: bytes } };
}

/**
 * Names a media after its file, as the API does: without its folders and its extension, cut to
 * 255 characters.
 *
 * @param fileName Name of the file, possibly with folders.
 * @returns The name of the media: "Le four" for "photos/Le four.png".
 */
export function getMockMediaName(fileName: string): string {
  const baseName = fileName.split(/[\\/]/).at(-1) ?? '';
  const dot = baseName.lastIndexOf('.');
  const stem = dot > 0 ? baseName.slice(0, dot) : baseName;
  return stem.slice(0, MOCK_MEDIA_NAME_MAX_LENGTH);
}

/** Parameters of {@link addMockUpload}. */
export interface AddMockUploadParams {
  /** File that the request describes. */
  request: MockUploadRequest;
  /** Id of the workspace of the caller, the folder of the file. */
  workspaceId: string;
  /** State of the mocks, which keeps the media. */
  state: MockMediaState;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/**
 * Adds a media to the library of the mocks and signs where its file goes, as
 * `POST /media/upload-url` answers: a `PUT` to the storage that the API stands in for, valid 15
 * minutes.
 *
 * @param params The file, the workspace, the state of the mocks and the time of the request.
 * @returns The answer of the API: the media and where its file goes.
 */
export function addMockUpload({
  request,
  workspaceId,
  state,
  now,
}: AddMockUploadParams): UploadUrlResponse {
  const type = MOCK_UPLOAD_TYPES[request.mimeType] ?? { kind: 'image', extension: '' };
  const seed: MockMediaSeed = {
    id: crypto.randomUUID(),
    name: getMockMediaName(request.fileName),
    kind: type.kind,
    mimeType: request.mimeType,
    size: request.size,
    altText: null,
    createdAt: new Date(now).toISOString(),
  };
  state.uploaded.push(seed);
  const expiresAt = new Date(now + MOCK_UPLOAD_LIFETIME_MS).toISOString();
  const query = new URLSearchParams({ expires: expiresAt, signature: MOCK_UPLOAD_SIGNATURE });
  const key = `${workspaceId}/${seed.id}${type.extension}`;
  return {
    media: toMockMedia({ seed, state }),
    upload: {
      url: `${API_BASE_URL}${MOCK_FILES_PATH}/${key}?${query.toString()}`,
      method: 'PUT',
      headers: { 'Content-Type': request.mimeType },
      expires_at: expiresAt,
    },
  };
}
