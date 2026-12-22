import { ApiError } from '../../../api/ApiError';
import { ACCEPTED_MEDIA_TYPES, MEDIA_MAX_SIZES } from '../constants/media';
import { UPLOAD_ISSUE_TEXTS } from '../constants/texts';

/** Why a file does not join the library: as the API tells it, or a sending that failed. */
export type UploadIssue = keyof typeof UPLOAD_ISSUE_TEXTS;

/**
 * Checks a file of the computer before sending it, as the API does: one of the types it takes,
 * not empty, and within the largest file of its kind.
 *
 * @param file Type and size of the file.
 * @returns Why the API would refuse it, or `undefined` for a file it takes.
 */
export function getUploadIssue(file: Pick<File, 'type' | 'size'>): UploadIssue | undefined {
  const type = file.type.trim().toLowerCase();
  const kind = Object.hasOwn(ACCEPTED_MEDIA_TYPES, type) ? ACCEPTED_MEDIA_TYPES[type] : undefined;
  if (!kind) {
    return 'unsupported_type';
  }
  if (file.size <= 0) {
    return 'empty_file';
  }
  return file.size > MEDIA_MAX_SIZES[kind] ? 'too_large' : undefined;
}

/**
 * Tells why the sending of a file failed, from the refusal of the API: the code of its first
 * issue that the editor knows, or a failure for anything else.
 *
 * @param error Error of the sending, of any kind.
 * @returns The reason to tell the user.
 */
export function readUploadIssue(error: unknown): UploadIssue {
  const issues = error instanceof ApiError ? (error.problem?.errors ?? []) : [];
  const isKnown = (code: string): code is UploadIssue => Object.hasOwn(UPLOAD_ISSUE_TEXTS, code);
  return issues.map(({ code }) => code).find(isKnown) ?? 'failed';
}

/** Parameters of {@link formatUploadIssue}. */
export interface FormatUploadIssueParams {
  /** Why the file does not join the library. */
  issue: UploadIssue;
  /** Name of the file, as the computer gives it. */
  fileName: string;
}

/**
 * Writes why a file does not join the library, after its name.
 *
 * @param params The reason and the name of the file.
 * @returns "« Le four.pdf » n’est pas une image ou une vidéo acceptée : …".
 */
export function formatUploadIssue({ issue, fileName }: FormatUploadIssueParams): string {
  return `«\u00a0${fileName}\u00a0» ${UPLOAD_ISSUE_TEXTS[issue]}`;
}
