import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { describeMedia, mediaQueryOptions } from '../../../../../../api/media';
import type { MediaResponse } from '../../../../../../api/types';
import { chooseMediaIds, getDraftMedia, toggleMediaId } from '../../../../utils/media';
import { getAltTextChanges, replaceLibraryMedia } from '../../utils';

/** Parameters of {@link useMediaPicker}. */
export interface UseMediaPickerParams {
  /** Whether the dialog is open: each opening starts again from the media of the post. */
  open: boolean;
  /** Ids of the media of the post, in their order, chosen when the dialog opens. */
  initialIds: readonly string[];
  /** Media of the library, as the API gave them. */
  library: readonly MediaResponse[];
  /** Called with the ids of the media chosen, in their order, once their descriptions are saved. */
  onAdd?: (mediaIds: string[]) => void;
}

/** Parameters of `changeAltText` of {@link MediaPickerState}. */
export interface ChangeAltTextParams {
  /** Id of the image. */
  mediaId: string;
  /** Description typed. */
  altText: string;
}

/** What {@link useMediaPicker} gives the dialog. */
export interface MediaPickerState {
  /** Ids of the media chosen, in the order they were chosen. */
  selectedIds: string[];
  /** Chooses a media after the others, or leaves it out when it is chosen. */
  toggle: (mediaId: string) => void;
  /** Chooses media after the others, such as the ones just uploaded, while room is left. */
  choose: (mediaIds: readonly string[]) => void;
  /** Gives the description of an image: the one typed, or the one of the library. */
  getAltText: (media: MediaResponse) => string;
  /** Keeps the description typed for an image, until "Ajouter le média" saves it. */
  changeAltText: (params: ChangeAltTextParams) => void;
  /** Saves the descriptions that changed, then gives the media chosen to the post. */
  add: () => Promise<void>;
  /** Whether the descriptions are being saved. */
  isAdding: boolean;
  /** Whether the last saving of the descriptions failed. */
  hasFailed: boolean;
}

/** Descriptions typed before any change. */
const NO_ALT_TEXTS: Readonly<Record<string, string>> = {};

/**
 * Keeps what the "Ajouter un média" dialog holds while it is open: the media chosen, in their
 * order, and the descriptions typed for the images. Each opening starts again from the media of
 * the post. "Ajouter le média" saves each description that changed (`PATCH /media/{media_id}`),
 * puts them in the library of the cache, then gives the media to the post; a failed saving keeps
 * the dialog open as it is.
 *
 * @param params Whether the dialog is open, the media of the post, the library and what to do
 *   with the media chosen.
 * @returns The media chosen, the descriptions and the actions on them.
 */
export function useMediaPicker({
  open,
  initialIds,
  library,
  onAdd,
}: UseMediaPickerParams): MediaPickerState {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>(() => [...initialIds]);
  const [altTexts, setAltTexts] = useState<Readonly<Record<string, string>>>(NO_ALT_TEXTS);
  const [isAdding, setIsAdding] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSelectedIds([...initialIds]);
      setAltTexts(NO_ALT_TEXTS);
      setHasFailed(false);
    }
  }

  /** Chooses a media after the others, or leaves it out. */
  function toggle(mediaId: string) {
    setSelectedIds((current) => toggleMediaId({ mediaIds: current, mediaId }));
  }

  /** Chooses media after the others, those already chosen kept in place. */
  function choose(mediaIds: readonly string[]) {
    setSelectedIds((current) => chooseMediaIds({ mediaIds: current, added: mediaIds }));
  }

  /** Gives the description typed for an image, or the one of the library. */
  function getAltText(media: MediaResponse): string {
    return altTexts[media.id] ?? media.alt_text ?? '';
  }

  /** Keeps the description typed for an image. */
  function changeAltText({ mediaId, altText }: ChangeAltTextParams) {
    setAltTexts((current) => ({ ...current, [mediaId]: altText }));
  }

  /** Saves the descriptions that changed, then gives the media to the post. */
  async function add() {
    const chosen = getDraftMedia({ library, mediaIds: selectedIds });
    const changes = getAltTextChanges({ media: chosen, altTexts });
    setIsAdding(true);
    setHasFailed(false);
    try {
      const described = await Promise.all(changes.map(describeMedia));
      queryClient.setQueryData(mediaQueryOptions().queryKey, (current) =>
        replaceLibraryMedia({ library: current, changed: described }),
      );
      onAdd?.([...selectedIds]);
    } catch {
      setHasFailed(true);
    } finally {
      setIsAdding(false);
    }
  }

  return { selectedIds, toggle, choose, getAltText, changeAltText, add, isAdding, hasFailed };
}
