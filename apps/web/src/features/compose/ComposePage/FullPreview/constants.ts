import type { Network } from '../../../../api/types';
import type { PreviewDevice } from './types';

/** Device of the full preview when it opens, as in the FullPreview mockup. */
export const DEFAULT_DEVICE: PreviewDevice = 'desktop';

/**
 * Lines of the text that each network shows before "… voir plus", by device, from the
 * FullPreview mockup. YouTube and TikTok, which the mockup leaves out, show it as X does (à
 * valider par Adam).
 */
export const PREVIEW_LINES: Readonly<Record<PreviewDevice, Readonly<Record<Network, number>>>> = {
  desktop: { facebook: 20, linkedin: 3, x: 20, youtube: 20, tiktok: 20 },
  mobile: { facebook: 6, linkedin: 3, x: 20, youtube: 20, tiktok: 20 },
};

/**
 * Width of the column of a network, by device, from the FullPreview mockup. The tokens have no
 * layout widths.
 */
export const NETWORK_COLUMN_WIDTHS: Readonly<Record<PreviewDevice, string>> = {
  desktop: '420px',
  mobile: '360px',
};
