import type { SegmentedOption } from '@fanal/ui';

import { COMPOSE_TEXTS } from '../constants/texts';
import type { ComposeView } from './types';

/** Width that the column of the sections starts from, before it shares the room (Main mockup). */
export const MAIN_COLUMN_BASIS = '520px';

/** Width that the column of the preview starts from, before it shares the room (Main mockup). */
export const ASIDE_COLUMN_BASIS = '340px';

/** Widest the preview grows on a tablet, centered in the column (TabletCompose mockup). */
export const TABLET_PREVIEW_MAX_WIDTH = '480px';

/** Views of the editor on a tablet, in the order of the TabletCompose mockup. */
export const COMPOSE_VIEWS = [
  { value: 'write', label: COMPOSE_TEXTS.writeView },
  { value: 'preview', label: COMPOSE_TEXTS.previewView },
] as const satisfies readonly SegmentedOption<ComposeView>[];

/**
 * Layer of the header and of the button bar of a phone, which stay on screen while the page
 * scrolls under them, below the toasts.
 */
export const PHONE_BAR_Z_INDEX = 1;

/** Spacing of the letters of "CONSEIL" (Main mockup). */
export const TIP_LABEL_LETTER_SPACING = '0.04em';
