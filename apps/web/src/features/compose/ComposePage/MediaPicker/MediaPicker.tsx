import { Button, Dialog, SegmentedControl, TextField } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { mediaQueryOptions } from '../../../../api/media';
import type { MediaResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { ALT_TEXT_MAX_LENGTH, POST_MEDIA_MAX_COUNT } from '../../constants/media';
import { MEDIA_PICKER_TEXTS } from '../../constants/texts';
import {
  formatAddLabel,
  formatChosenCount,
  formatMediaMeta,
  getAltTextLabel,
  getDraftMedia,
} from '../../utils/media';
import { MEDIA_PICKER_TABS } from './constants';
import { useMediaPicker } from './hooks/useMediaPicker/useMediaPicker';
import { useMediaUpload } from './hooks/useMediaUpload/useMediaUpload';
import { MediaOption } from './MediaOption/MediaOption';
import * as styles from './MediaPicker.css';
import type { MediaPickerTab } from './types';
import { UploadZone } from './UploadZone/UploadZone';

/** Props of {@link MediaPicker}. */
export interface MediaPickerProps {
  /**
   * Whether the dialog is open. Each opening starts again from `selectedIds`.
   *
   * @default false
   */
  open?: boolean;
  /** Ids of the media of the post, in their order, chosen when the dialog opens; none by default. */
  selectedIds?: readonly string[];
  /**
   * IANA time zone of the user, whose day the uploads follow.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /**
   * Called by "Ajouter le média" with the ids of the media chosen, in their order, once the
   * descriptions are saved. The caller gives them to the post and closes the dialog.
   */
  onAdd?: (mediaIds: string[]) => void;
  /** Called by "Annuler", "Fermer" and Escape: the choice is lost, the descriptions unsaved. */
  onClose?: () => void;
}

/** Media of a post that has none. */
const NO_MEDIA: readonly string[] = [];

/** Library before it is read. */
const NO_LIBRARY: readonly MediaResponse[] = [];

/**
 * "Ajouter un média" dialog of the editor, from the MediaPicker mockup, with two tabs.
 * "Bibliothèque" shows the library of the workspace, where the user chooses up to 4 media,
 * numbered in the order of the post, then a description for each image chosen. "Importer" sends
 * images and videos of the computer to the library, dropped or picked: the ones that joined it
 * are chosen after the others, and the dialog goes back to the library. The footer tells how many
 * media are chosen; "Ajouter le média" saves the descriptions and gives the media to the post.
 * The media of the post are chosen when it opens, so leaving one out removes it from the post. A
 * library that cannot be read shows its message with "Réessayer" in the dialog, never the server
 * error page.
 */
export function MediaPicker({
  open = false,
  selectedIds = NO_MEDIA,
  timeZone = DEFAULT_TIME_ZONE,
  onAdd,
  onClose,
}: MediaPickerProps) {
  const { data, isError, refetch } = useQuery({
    ...mediaQueryOptions(),
    enabled: open,
    throwOnError: false,
  });
  const library = data?.items ?? NO_LIBRARY;
  const picker = useMediaPicker({ open, initialIds: selectedIds, library, onAdd });
  const [tab, setTab] = useState<MediaPickerTab>('library');
  const [wasOpen, setWasOpen] = useState(open);
  const uploader = useMediaUpload({
    open,
    onUploaded: (media) => {
      picker.choose(media.map(({ id }) => id));
    },
  });
  const isLibraryTab = tab === 'library';

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTab('library');
    }
  }

  /** Sends the files, then goes back to the library when all of them joined it. */
  async function uploadFiles(files: File[]) {
    const hasJoined = await uploader.upload(files);
    if (hasJoined) {
      setTab('library');
    }
  }
  const chosenImages = getDraftMedia({ library, mediaIds: picker.selectedIds }).filter(
    ({ kind }) => kind === 'image',
  );
  const isFull = picker.selectedIds.length >= POST_MEDIA_MAX_COUNT;
  const showsLoadFailure = isLibraryTab && isError && !data;
  const showsEmptyLibrary = isLibraryTab && data !== undefined && library.length === 0;
  const showsLibrary = isLibraryTab && library.length > 0;
  const showsAltTexts = isLibraryTab && chosenImages.length > 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={MEDIA_PICKER_TEXTS.title}
      size="xl"
      actions={
        open && (
          <>
            <span role="status" className={styles.count}>
              {formatChosenCount(picker.selectedIds.length)}
            </span>
            <Button onClick={onClose}>{MEDIA_PICKER_TEXTS.cancel}</Button>
            <Button variant="primary" disabled={picker.isAdding} onClick={() => void picker.add()}>
              {formatAddLabel(picker.selectedIds.length)}
            </Button>
          </>
        )
      }
    >
      {open && (
        <div className={styles.content}>
          <SegmentedControl
            label={MEDIA_PICKER_TEXTS.title}
            options={MEDIA_PICKER_TABS}
            value={tab}
            onChange={setTab}
            className={styles.tabs}
          />
          {!isLibraryTab && (
            <UploadZone
              busy={uploader.isUploading}
              errors={uploader.errors}
              onFiles={(files) => void uploadFiles(files)}
            />
          )}
          {isLibraryTab && <p className={styles.intro}>{MEDIA_PICKER_TEXTS.intro}</p>}
          {showsLoadFailure && (
            <div className={styles.notice}>
              <p className={styles.noticeText}>{MEDIA_PICKER_TEXTS.loadFailed}</p>
              <Button onClick={() => void refetch()}>{MEDIA_PICKER_TEXTS.retry}</Button>
            </div>
          )}
          {showsEmptyLibrary && <p className={styles.noticeText}>{MEDIA_PICKER_TEXTS.empty}</p>}
          {showsLibrary && (
            <ul className={styles.grid}>
              {library.map((media) => {
                const index = picker.selectedIds.indexOf(media.id);
                const isChosen = index !== -1;
                return (
                  <li key={media.id}>
                    <MediaOption
                      media={media}
                      meta={formatMediaMeta({ media, timeZone })}
                      rank={isChosen ? index + 1 : undefined}
                      disabled={isFull && !isChosen}
                      onToggle={() => {
                        picker.toggle(media.id);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          )}
          {showsAltTexts && (
            <div className={styles.altTexts}>
              {chosenImages.map((media) => (
                <TextField
                  key={media.id}
                  label={getAltTextLabel({ name: media.name, imageCount: chosenImages.length })}
                  hint={MEDIA_PICKER_TEXTS.altTextHint}
                  value={picker.getAltText(media)}
                  maxLength={ALT_TEXT_MAX_LENGTH}
                  onChange={(event) => {
                    picker.changeAltText({ mediaId: media.id, altText: event.target.value });
                  }}
                />
              ))}
            </div>
          )}
          {picker.hasFailed && (
            <p role="alert" className={styles.error}>
              {MEDIA_PICKER_TEXTS.describeFailed}
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}
