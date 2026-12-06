import { COMPOSE_TEXTS } from '../constants/texts';

/** Parameters of {@link getComposeTitle}. */
export interface GetComposeTitleParams {
  /** Whether the address names a saved post, `/publier/$postId`, rather than a new one. */
  isSavedPost?: boolean;
  /** Whether the user may change the post: a draft, or a post sent back, for those who write. */
  isEditable?: boolean;
}

/**
 * Names the editor after what it shows, as `docs/maquettes/decisions-6-decembre.md` (« Éditeur »)
 * asks: a new post, a draft taken up again, or a post read without changing it.
 *
 * @param params Whether the post is saved, and whether the user may change it.
 * @returns « Nouvelle publication », « Modifier le brouillon » or « Publication ».
 * @example getComposeTitle({ isSavedPost: true, isEditable: true }) // 'Modifier le brouillon'
 */
export function getComposeTitle({
  isSavedPost = false,
  isEditable = false,
}: GetComposeTitleParams = {}): string {
  if (!isSavedPost) {
    return COMPOSE_TEXTS.title;
  }
  return isEditable ? COMPOSE_TEXTS.editDraftTitle : COMPOSE_TEXTS.readOnlyTitle;
}

/**
 * Writes the breadcrumb above the title of the editor on a desktop, which ends with that title.
 *
 * @param title Title of the editor; « Nouvelle publication » when missing or blank.
 * @returns Such as « Publications / Modifier le brouillon ».
 * @example formatComposeEyebrow('Publication') // 'Publications / Publication'
 */
export function formatComposeEyebrow(title?: string): string {
  const trimmedTitle = title?.trim() ?? '';
  const shownTitle = trimmedTitle === '' ? COMPOSE_TEXTS.title : trimmedTitle;
  return `${COMPOSE_TEXTS.eyebrowSection}${COMPOSE_TEXTS.eyebrowSeparator}${shownTitle}`;
}
