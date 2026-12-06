import { COMPOSE_TEXTS } from '../constants/texts';
import { COMPOSE_TITLES } from '../constants/titles';
import type { ComposeKind } from '../types';

/** Parameters of {@link getComposeTitle}. */
export interface GetComposeTitleParams {
  /** Whether the address names a saved post, `/publier/$postId`, rather than a new one. */
  isSavedPost?: boolean;
  /** Whether the user may change the post: a draft, or a post sent back, for those who write. */
  isEditable?: boolean;
}

/**
 * Tells what the editor shows: a new post, a draft taken up again, or a post read without
 * changing it. A saved post whose right to change it is unknown is read only.
 *
 * @param params Whether the post is saved, and whether the user may change it.
 * @returns The kind of post, which picks the titles of the editor.
 */
function getComposeKind({
  isSavedPost = false,
  isEditable = false,
}: GetComposeTitleParams = {}): ComposeKind {
  if (!isSavedPost) {
    return 'new';
  }
  return isEditable ? 'editDraft' : 'readOnly';
}

/**
 * Names the editor after what it shows, as `docs/maquettes/decisions-6-decembre.md` (« Éditeur »)
 * asks: a new post, a draft taken up again, or a post read without changing it.
 *
 * @param params Whether the post is saved, and whether the user may change it.
 * @returns « Nouvelle publication », « Modifier le brouillon » or « Publication ».
 * @example getComposeTitle({ isSavedPost: true, isEditable: true }) // 'Modifier le brouillon'
 */
export function getComposeTitle(params: GetComposeTitleParams = {}): string {
  return COMPOSE_TITLES[getComposeKind(params)].title;
}

/**
 * Titles the browser tab of the editor after its page, as the decisions of December 6 ask
 * (part 7).
 *
 * @param params Whether the post is saved, and whether the user may change it.
 * @returns « Fanal, nouvelle publication », « Fanal, modifier le brouillon » or « Fanal,
 * publication ».
 * @example getComposeDocumentTitle({ isSavedPost: true }) // 'Fanal, publication'
 */
export function getComposeDocumentTitle(params: GetComposeTitleParams = {}): string {
  return COMPOSE_TITLES[getComposeKind(params)].documentTitle;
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
