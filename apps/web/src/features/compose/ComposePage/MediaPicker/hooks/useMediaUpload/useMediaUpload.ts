import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { MEDIA_QUERY_KEY } from '../../../../../../api/constants';
import { mediaQueryOptions, uploadMedia } from '../../../../../../api/media';
import type { MediaResponse } from '../../../../../../api/types';
import { formatUploadIssue, getUploadIssue, readUploadIssue } from '../../../../utils/uploads';
import { addLibraryMedia } from '../../utils';

/** Parameters of {@link useMediaUpload}. */
export interface UseMediaUploadParams {
  /** Whether the dialog is open: each opening forgets the messages of the last sending. */
  open: boolean;
  /** Called with the media that joined the library, in the order of their files. */
  onUploaded?: (media: MediaResponse[]) => void;
}

/** What {@link useMediaUpload} gives the dialog. */
export interface MediaUploadState {
  /**
   * Sends the files to the library, one after the other; resolves, once all are done, whether
   * every file joined it.
   */
  upload: (files: readonly File[]) => Promise<boolean>;
  /** Whether files are on their way. */
  isUploading: boolean;
  /** Why each file of the last sending did not join the library, in the order of the files. */
  errors: string[];
}

/** Messages of a sending without failure. */
const NO_ERRORS: string[] = [];

/**
 * Sends the files of the computer to the library, from the "Importer" tab: each file is checked as
 * the API checks it, then uploaded (`POST /media/upload-url`, then its signed address). The media
 * that joined the library go first in its cache, and the library is read again, since a failed
 * sending may leave a media there. Each refused file gets its message.
 *
 * @param params Whether the dialog is open, and what to do with the media uploaded.
 * @returns How to send files, whether they are on their way, and the messages of the refused ones.
 */
export function useMediaUpload({ open, onUploaded }: UseMediaUploadParams): MediaUploadState {
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>(NO_ERRORS);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setErrors(NO_ERRORS);
    }
  }

  /** Sends each file in turn, then tells which ones joined the library. */
  async function upload(files: readonly File[]): Promise<boolean> {
    if (files.length === 0) {
      return false;
    }
    setIsUploading(true);
    setErrors(NO_ERRORS);
    const uploaded: MediaResponse[] = [];
    const messages: string[] = [];
    for (const file of files) {
      const issue = getUploadIssue(file);
      if (issue) {
        messages.push(formatUploadIssue({ issue, fileName: file.name }));
        continue;
      }
      try {
        uploaded.push(await uploadMedia(file));
      } catch (error) {
        messages.push(formatUploadIssue({ issue: readUploadIssue(error), fileName: file.name }));
      }
    }
    if (uploaded.length > 0) {
      queryClient.setQueryData(mediaQueryOptions().queryKey, (current) =>
        addLibraryMedia({ library: current, added: uploaded }),
      );
    }
    void queryClient.invalidateQueries({ queryKey: MEDIA_QUERY_KEY });
    setErrors(messages);
    setIsUploading(false);
    if (uploaded.length > 0) {
      onUploaded?.(uploaded);
    }
    return messages.length === 0;
  }

  return { upload, isUploading, errors };
}
