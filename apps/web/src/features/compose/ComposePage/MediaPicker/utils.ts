import type { DescribeMediaParams } from '../../../../api/media';
import type { MediaListResponse, MediaResponse } from '../../../../api/types';

/** Parameters of {@link getAltTextChanges}. */
export interface GetAltTextChangesParams {
  /** Media chosen, as the library gives them. */
  media: readonly MediaResponse[];
  /** Descriptions typed in the dialog, by id of media; a media left out keeps its own. */
  altTexts: Readonly<Record<string, string>>;
}

/**
 * Lists the descriptions to save once "Ajouter le média" is pressed: those of the images whose
 * typed description differs from the one of the library, surrounding blanks aside. A blank one
 * clears the description. A video has no description to save.
 *
 * @param params The media chosen and the descriptions typed.
 * @returns One change per image to describe again, in the order of the media.
 */
export function getAltTextChanges({
  media,
  altTexts,
}: GetAltTextChangesParams): DescribeMediaParams[] {
  return media.flatMap((item) => {
    const typed = altTexts[item.id];
    const isTypedImage = item.kind === 'image' && typed !== undefined;
    if (!isTypedImage) {
      return [];
    }
    const altText = typed.trim();
    const isUnchanged = altText === (item.alt_text ?? '').trim();
    if (isUnchanged) {
      return [];
    }
    return [{ mediaId: item.id, altText: altText === '' ? null : altText }];
  });
}

/** Parameters of {@link addLibraryMedia}. */
export interface AddLibraryMediaParams {
  /** Library in the cache, or `undefined` before it was read. */
  library: MediaListResponse | undefined;
  /** Media just uploaded, in the order of their sending. */
  added: readonly MediaResponse[];
}

/**
 * Puts the media just uploaded first in the library of the cache, the last one first, as
 * `GET /media` orders them. A media already there is not repeated.
 *
 * @param params The library and the media uploaded.
 * @returns The new library; the media alone when none was read.
 */
export function addLibraryMedia({ library, added }: AddLibraryMediaParams): MediaListResponse {
  const newest = [...added].reverse();
  const isNew = (item: MediaResponse) => !newest.some(({ id }) => id === item.id);
  return { ...library, items: [...newest, ...(library?.items ?? []).filter(isNew)] };
}

/** Parameters of {@link replaceLibraryMedia}. */
export interface ReplaceLibraryMediaParams {
  /** Library in the cache, or `undefined` before it was read. */
  library: MediaListResponse | undefined;
  /** Media that the API answered after a change. */
  changed: readonly MediaResponse[];
}

/**
 * Puts the media that the API changed in the library of the cache, at their place.
 *
 * @param params The library and the changed media.
 * @returns The new library, or `undefined` when none was read.
 */
export function replaceLibraryMedia({
  library,
  changed,
}: ReplaceLibraryMediaParams): MediaListResponse | undefined {
  if (!library) {
    return undefined;
  }
  const items = library.items.map((item) => changed.find(({ id }) => id === item.id) ?? item);
  return { ...library, items };
}
