/** Side of the avatar of the account in the preview (Main and FullPreview mockups). */
export const PREVIEW_AVATAR_SIZE = '40px';

/**
 * Height of the first media of the post, by where the post shows: 200 px in the editor (Main
 * mockup), 220 px on a phone and 260 px on a computer in the full preview (FullPreview mockup).
 */
export const PREVIEW_MEDIA_HEIGHTS = {
  editor: '200px',
  mobile: '220px',
  desktop: '260px',
} as const;

/**
 * Custom property that holds the number of lines of a cut text, set on the text by the post, since
 * it changes with the network and the device (FullPreview mockup).
 */
export const PREVIEW_LINES_PROPERTY = '--fanal-preview-lines';
