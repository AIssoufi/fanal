import { FOCUS_RING_WIDTH } from '../../../../../styles/constants';

/** How long « Copié » stays on the button after a copy, in milliseconds (SbButtonDocs mockup). */
export const COPIED_DURATION_MS = 2000;

/**
 * Offset of the focus ring of « Copier », drawn inside the button: the rounded frame of the story
 * clips what goes past its edge, and the button touches its right edge.
 */
export const INSET_FOCUS_RING_OFFSET = `calc(-1 * ${FOCUS_RING_WIDTH})`;
