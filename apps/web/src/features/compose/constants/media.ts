import type { MediaKind } from '../../../api/types';

/** Most media a post shows, as the API takes them and the MediaPicker mockup says. */
export const POST_MEDIA_MAX_COUNT = 4;

/** Longest description of a media, the limit of X, as the API takes it. */
export const ALT_TEXT_MAX_LENGTH = 1000;

/** Day a media was uploaded, after its kind: "2 déc." (MediaPicker mockup). */
export const MEDIA_DAY_FORMAT = {
  day: 'numeric',
  month: 'short',
} as const satisfies Intl.DateTimeFormatOptions;

/** Bytes in a mebibyte, the unit of the largest files. */
const MIB_BYTES = 1024 * 1024;

/** Kind of each type of file that the API takes, as `domain/media.py` lists them. */
export const ACCEPTED_MEDIA_TYPES: Readonly<Record<string, MediaKind>> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
  'video/mp4': 'video',
  'video/quicktime': 'video',
};

/** Types that the file picker of the computer offers, the ones the API takes. */
export const MEDIA_FILE_ACCEPT = Object.keys(ACCEPTED_MEDIA_TYPES).join(',');

/** Largest file of each kind, in bytes, as the API takes it: 10 MiB an image, 200 MiB a video. */
export const MEDIA_MAX_SIZES: Readonly<Record<MediaKind, number>> = {
  image: 10 * MIB_BYTES,
  video: 200 * MIB_BYTES,
};
