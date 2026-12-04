import type { PREVIEW_MEDIA_HEIGHTS } from './constants';

/** Where a post shows its first media, which sets its height: one of {@link PREVIEW_MEDIA_HEIGHTS}. */
export type PreviewMediaSize = keyof typeof PREVIEW_MEDIA_HEIGHTS;
