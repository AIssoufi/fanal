import type { DIALOG_ICON_POSITIONS, DIALOG_SIZES } from './constants';

/** Size of a dialog, one of {@link DIALOG_SIZES}. */
export type DialogSize = (typeof DIALOG_SIZES)[number];

/** Place of the mark of a dialog, one of {@link DIALOG_ICON_POSITIONS}. */
export type DialogIconPosition = (typeof DIALOG_ICON_POSITIONS)[number];
