/** Most media a post shows, as the API takes them and the MediaPicker mockup says. */
export const POST_MEDIA_MAX_COUNT = 4;

/** Longest description of a media, the limit of X, as the API takes it. */
export const ALT_TEXT_MAX_LENGTH = 1000;

/** Day a media was uploaded, after its kind: "2 déc." (MediaPicker mockup). */
export const MEDIA_DAY_FORMAT = {
  day: 'numeric',
  month: 'short',
} as const satisfies Intl.DateTimeFormatOptions;
