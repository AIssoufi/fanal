import { FOCUS_RING_WIDTH } from '../../../../../styles/constants';
import { PREVIEW_TEXTS } from '../../constants';
import type { CopyStatus } from './types';

/**
 * How long « Copié », or « Copie impossible », stays on the button after a copy, in milliseconds
 * (SbButtonDocs mockup, decision of December 8, 2026).
 */
export const COPY_FEEDBACK_DURATION_MS = 2000;

/** What « Copier » says at each step of a copy. */
export const COPY_BUTTON_LABELS: Readonly<Record<CopyStatus, string>> = {
  idle: PREVIEW_TEXTS.copy,
  copied: PREVIEW_TEXTS.copied,
  failed: PREVIEW_TEXTS.copyFailed,
};

/** What the page announces to screen readers at each step of a copy: nothing at rest. */
export const COPY_ANNOUNCEMENTS: Readonly<Record<CopyStatus, string>> = {
  idle: '',
  copied: PREVIEW_TEXTS.copied,
  failed: PREVIEW_TEXTS.copyFailed,
};

/**
 * Offset of the focus ring of « Copier », drawn inside the button: the rounded frame of the story
 * clips what goes past its edge, and the button touches its right edge.
 */
export const INSET_FOCUS_RING_OFFSET = `calc(-1 * ${FOCUS_RING_WIDTH})`;
