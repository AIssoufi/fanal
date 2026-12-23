import { isNetwork, NETWORKS } from '@fanal/ui';

import type { Network, PostResponse } from '../../../api/types';
import { nameMemberInSentence } from '../../../utils/names';
import { DRAFTS_TEXTS } from '../constants/texts';

/**
 * Writes the number of drafts above the list, as the Drafts mockup does.
 *
 * @param count Number of drafts listed.
 * @returns "Aucun brouillon", "1 brouillon" or "4 brouillons"; "Aucun brouillon" for a value that
 *   is not a whole number of zero or more.
 */
export function formatDraftCount(count: number): string {
  const isCount = Number.isInteger(count) && count >= 0;
  if (!isCount || count === 0) {
    return DRAFTS_TEXTS.noDraft;
  }
  return count === 1 ? DRAFTS_TEXTS.oneDraft : `${String(count)} brouillons`;
}

/**
 * Counts the messages of a thread: the body, then the next messages.
 *
 * @param post Post of the API.
 * @returns The number of messages, or 0 for a single post, which shows no badge.
 * @example threadSizeOf({ ...post, thread: ['Étape 2', 'Étape 3'] }) // 3
 */
export function threadSizeOf(post: Pick<PostResponse, 'thread'>): number {
  const nextMessages = Array.isArray(post.thread) ? post.thread.length : 0;
  return nextMessages > 0 ? nextMessages + 1 : 0;
}

/**
 * Writes the badge of a thread, as the Drafts mockup does.
 *
 * @param size Number of messages of the thread.
 * @returns "Fil de 3 messages".
 */
export function formatThreadBadge(size: number): string {
  return `Fil de ${String(size)} messages`;
}

/**
 * Gives the networks of the accounts of a post, once each, in the order of the API.
 *
 * @param post Post of the API.
 * @returns The networks, without those that the interface does not know.
 */
export function networksOf(post: Pick<PostResponse, 'targets'>): Network[] {
  const networks = post.targets.map(({ network }) => network).filter(isNetwork);
  return [...new Set(networks)];
}

/**
 * Writes the names of the networks of a post, as the Drafts mockup lists them.
 *
 * @param post Post of the API.
 * @returns "YouTube, TikTok", or an empty text for a post without account.
 */
export function formatNetworkNames(post: Pick<PostResponse, 'targets'>): string {
  return networksOf(post)
    .map((network) => NETWORKS[network].name)
    .join(', ');
}

/**
 * Gives the name of a draft in the list and in the confirmation of its deletion.
 *
 * @param post Post of the API.
 * @returns Its title without its surrounding blanks, or "Sans titre" without one.
 */
export function draftTitleOf(post: Pick<PostResponse, 'title'>): string {
  const title = post.title?.trim();
  const hasTitle = title !== undefined && title !== '';
  return hasTitle ? title : DRAFTS_TEXTS.untitled;
}

/**
 * Writes the title of the confirmation of a deletion, as the DeleteDraft mockup does.
 *
 * @param post Post of the API.
 * @returns "Supprimer le brouillon « Live depuis l’atelier » ?", or "Supprimer ce brouillon ?"
 *   for a draft without title.
 */
export function formatDeleteTitle(post: Pick<PostResponse, 'title'>): string {
  const title = post.title?.trim();
  return title
    ? `Supprimer le brouillon «\u00a0${title}\u00a0»\u00a0?`
    : DRAFTS_TEXTS.deleteUntitledTitle;
}

/** Parameters of {@link formatChange}. */
export interface FormatChangeParams {
  /** How long ago the draft changed, such as "il y a 2 h"; nothing for an unknown date. */
  changedAgo: string | undefined;
  /** Name of the author, or nothing once they deleted their account. */
  authorName: string | null | undefined;
}

/**
 * Writes when a draft changed and who wrote it, as the Drafts mockup does.
 *
 * @param params How long ago, and the author.
 * @returns "Modifié il y a 2 h par Camille Roux", "Modifié il y a 2 h par un ancien membre" once
 *   the author deleted their account, or `undefined` for an unknown date.
 */
export function formatChange({ changedAgo, authorName }: FormatChangeParams): string | undefined {
  if (!changedAgo) {
    return undefined;
  }
  return `Modifié ${changedAgo} par ${nameMemberInSentence(authorName)}`;
}
