import type { MediaResponse } from '../../../api/types';
import { APP_LOCALE } from '../../../constants/locale';
import { toUsableTimeZone } from '../../../utils/timeZones';
import { MEDIA_DAY_FORMAT, POST_MEDIA_MAX_COUNT } from '../constants/media';
import { MEDIA_PICKER_TEXTS } from '../constants/texts';

/** What tells whether a media needs a description: its kind and its description. */
export type DescribedMedia = Pick<MediaResponse, 'kind' | 'alt_text'>;

/**
 * Tells whether a media still needs a description to go out, as the API checks it: an image
 * without one, or with blanks only. A video needs none.
 *
 * @param media Kind and description of the media.
 * @returns Whether it is an image without description.
 */
export function needsAltText(media: DescribedMedia): boolean {
  const isImage = media.kind === 'image';
  const hasAltText = (media.alt_text ?? '').trim() !== '';
  return isImage && !hasAltText;
}

/** Parameters of {@link getDraftMedia}. */
export interface GetDraftMediaParams {
  /** Media of the library of the workspace. */
  library: readonly MediaResponse[];
  /** Ids of the media of the post, in their order. */
  mediaIds: readonly string[];
}

/**
 * Gives the media of a post from the library, in the order of the post. An id that the library
 * does not hold, or not yet, is left out.
 *
 * @param params The library and the ids of the post.
 * @returns The media of the post that the library holds.
 */
export function getDraftMedia({ library, mediaIds }: GetDraftMediaParams): MediaResponse[] {
  return mediaIds.flatMap((mediaId) => {
    const media = library.find(({ id }) => id === mediaId);
    return media ? [media] : [];
  });
}

/** Parameters of {@link toggleMediaId}. */
export interface ToggleMediaIdParams {
  /** Ids of the media chosen, in the order they were chosen. */
  mediaIds: readonly string[];
  /** Id of the media that the user presses. */
  mediaId: string;
  /**
   * Most media that may be chosen.
   *
   * @default 4
   */
  maxCount?: number;
}

/**
 * Chooses a media after the others, or leaves it out when it is chosen, as the MediaPicker
 * mockup does: once the most media are chosen, another one is not added.
 *
 * @param params The media chosen, the one pressed and the most media.
 * @returns The new ids, in their order.
 * @example toggleMediaId({ mediaIds: ['a', 'b'], mediaId: 'a' }) // ['b']
 */
export function toggleMediaId({
  mediaIds,
  mediaId,
  maxCount = POST_MEDIA_MAX_COUNT,
}: ToggleMediaIdParams): string[] {
  if (mediaIds.includes(mediaId)) {
    return mediaIds.filter((id) => id !== mediaId);
  }
  const isFull = mediaIds.length >= maxCount;
  return isFull ? [...mediaIds] : [...mediaIds, mediaId];
}

/** Parameters of {@link chooseMediaIds}. */
export interface ChooseMediaIdsParams {
  /** Ids of the media chosen, in the order they were chosen. */
  mediaIds: readonly string[];
  /** Ids of the media to choose after them, such as the ones just uploaded. */
  added: readonly string[];
  /**
   * Most media that may be chosen.
   *
   * @default 4
   */
  maxCount?: number;
}

/**
 * Chooses media after the others while room is left; a media already chosen keeps its place.
 *
 * @param params The media chosen, the ones to add and the most media.
 * @returns The new ids, in their order.
 * @example chooseMediaIds({ mediaIds: ['a'], added: ['a', 'b'] }) // ['a', 'b']
 */
export function chooseMediaIds({
  mediaIds,
  added,
  maxCount = POST_MEDIA_MAX_COUNT,
}: ChooseMediaIdsParams): string[] {
  const chosen = [...mediaIds];
  for (const mediaId of added) {
    const hasRoom = chosen.length < maxCount;
    if (hasRoom && !chosen.includes(mediaId)) {
      chosen.push(mediaId);
    }
  }
  return chosen;
}

/** Parameters of {@link formatMediaMeta}. */
export interface FormatMediaMetaParams {
  /** Kind of the media and when it was uploaded. */
  media: Pick<MediaResponse, 'kind' | 'created_at'>;
  /** IANA time zone of the user, whose day the date follows. */
  timeZone: string;
}

/**
 * Writes the kind of a media and the day it was uploaded, under its name in the library.
 *
 * @param params The media and the time zone of the user.
 * @returns "Photo · 2 déc.", "Vidéo · 24 nov.", or the kind alone without a valid date.
 */
export function formatMediaMeta({ media, timeZone }: FormatMediaMetaParams): string {
  const kind = media.kind === 'video' ? MEDIA_PICKER_TEXTS.video : MEDIA_PICKER_TEXTS.photo;
  const uploadedAt = new Date(media.created_at);
  if (Number.isNaN(uploadedAt.getTime())) {
    return kind;
  }
  const format = new Intl.DateTimeFormat(APP_LOCALE, {
    ...MEDIA_DAY_FORMAT,
    timeZone: toUsableTimeZone(timeZone),
  });
  return `${kind} · ${format.format(uploadedAt)}`;
}

/**
 * Writes how many media are chosen, at the bottom of the dialog (MediaPicker mockup).
 *
 * @param count Media chosen.
 * @returns "Aucun média choisi", "1 sur 4 choisi" or "3 sur 4 choisis".
 */
export function formatChosenCount(count: number): string {
  if (count <= 0) {
    return MEDIA_PICKER_TEXTS.noneChosen;
  }
  const unit = count === 1 ? MEDIA_PICKER_TEXTS.chosenOne : MEDIA_PICKER_TEXTS.chosenMany;
  return `${String(count)} ${MEDIA_PICKER_TEXTS.chosenOf} ${String(POST_MEDIA_MAX_COUNT)} ${unit}`;
}

/**
 * Writes the primary button of the dialog, by how many media are chosen (MediaPicker mockup).
 *
 * @param count Media chosen.
 * @returns "Ajouter le média" up to one, "Ajouter 3 médias" past it.
 */
export function formatAddLabel(count: number): string {
  if (count <= 1) {
    return MEDIA_PICKER_TEXTS.addOne;
  }
  return `${MEDIA_PICKER_TEXTS.add} ${String(count)} ${MEDIA_PICKER_TEXTS.manyMedia}`;
}

/** Parameters of {@link getAltTextLabel}. */
export interface GetAltTextLabelParams {
  /** Name of the image that the field describes. */
  name: string;
  /** Images chosen, each with its field. */
  imageCount: number;
}

/**
 * Gives the label of the field of the description of an image: the one of the MediaPicker
 * mockup for a single image; with several, the name of the image follows, to tell the fields
 * apart.
 *
 * @param params The name of the image and how many images are chosen.
 * @returns "Description de l’image pour les personnes malvoyantes", followed by " · Le four" when
 *   several images are chosen.
 */
export function getAltTextLabel({ name, imageCount }: GetAltTextLabelParams): string {
  const isOnlyImage = imageCount <= 1;
  return isOnlyImage
    ? MEDIA_PICKER_TEXTS.altTextLabel
    : `${MEDIA_PICKER_TEXTS.altTextLabel} · ${name}`;
}
