import { Button, Icon } from '@fanal/ui';
import { type DragEvent, useRef, useState } from 'react';

import { MEDIA_FILE_ACCEPT } from '../../../constants/media';
import { MEDIA_PICKER_TEXTS } from '../../../constants/texts';
import * as styles from './UploadZone.css';

/** Props of {@link UploadZone}. */
export interface UploadZoneProps {
  /** Called with the files dropped or chosen, in their order. */
  onFiles?: (files: File[]) => void;
  /**
   * Whether files are on their way: "Parcourir les fichiers" waits, and the zone says so.
   *
   * @default false
   */
  busy?: boolean;
  /** Why each file of the last sending did not join the library; none by default. */
  errors?: readonly string[];
}

/** Messages of a sending without failure. */
const NO_ERRORS: readonly string[] = [];

/**
 * Tells whether a drag carries files from the computer, rather than a text or a link.
 *
 * @param event Drag event over the zone.
 * @returns Whether it carries files.
 */
function carriesFiles(event: DragEvent<HTMLElement>): boolean {
  return event.dataTransfer.types.includes('Files');
}

/**
 * "Importer" tab of the "Ajouter un média" dialog, from the MediaPicker mockup: a dashed zone where
 * images and videos of the computer are dropped, and "Parcourir les fichiers", which opens the
 * file picker on the types the API takes. The zone tints while files hover it, says when files are
 * on their way, and lists why the refused ones did not join the library.
 */
export function UploadZone({ onFiles, busy = false, errors = NO_ERRORS }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  /** Lets files be dropped, and tints the zone. */
  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!carriesFiles(event)) {
      return;
    }
    event.preventDefault();
    setIsDragging(true);
  }

  /** Sends the files dropped, unless files are already on their way. */
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const files = [...event.dataTransfer.files];
    if (!busy && files.length > 0) {
      onFiles?.(files);
    }
  }

  return (
    <div
      className={styles.zoneRecipe({ dragging: isDragging })}
      onDragOver={handleDragOver}
      onDragLeave={() => {
        setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      <Icon name="upload" className={styles.icon} />
      <p className={styles.title}>{MEDIA_PICKER_TEXTS.dropTitle}</p>
      <p role="status" className={styles.hint}>
        {busy ? MEDIA_PICKER_TEXTS.uploading : MEDIA_PICKER_TEXTS.dropHint}
      </p>
      <Button
        disabled={busy}
        onClick={() => {
          inputRef.current?.click();
        }}
      >
        {MEDIA_PICKER_TEXTS.browse}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={MEDIA_FILE_ACCEPT}
        multiple
        hidden
        tabIndex={-1}
        aria-label={MEDIA_PICKER_TEXTS.browse}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = '';
          if (files.length > 0) {
            onFiles?.(files);
          }
        }}
      />
      {errors.length > 0 && (
        <ul role="alert" className={styles.errors}>
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
