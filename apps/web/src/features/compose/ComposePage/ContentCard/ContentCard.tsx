import { Card, CharCounter } from '@fanal/ui';
import { useId, useRef } from 'react';

import type { MediaResponse, Network } from '../../../../api/types';
import { POST_MEDIA_MAX_COUNT } from '../../constants/media';
import { COMPOSE_TEXTS } from '../../constants/texts';
import type { NetworkSignatures } from '../../types';
import { countSignedCharacters } from '../../utils/signature';
import { CONTENT_ROWS } from './constants';
import { FieldError } from '../FieldError/FieldError';
import * as styles from './ContentCard.css';
import { useTextInsertion } from './hooks/useTextInsertion/useTextInsertion';
import { MediaRow } from './MediaRow/MediaRow';
import { TextToolbar } from './TextToolbar/TextToolbar';

/** Props of {@link ContentCard}. */
export interface ContentCardProps {
  /** Text of the post; empty by default. */
  body?: string;
  /** Called with the new text at each key. */
  onBodyChange?: (body: string) => void;
  /** Networks of the accounts of the post, one counter each; none by default. */
  networks?: readonly Network[];
  /** Signatures of the chosen accounts, by network, which each counter adds; none by default. */
  signatures?: NetworkSignatures;
  /**
   * Whether the text is locked, for a viewer or a post that left the drafts.
   *
   * @default false
   */
  readOnly?: boolean;
  /** Id of the text area; a generated one by default. */
  id?: string;
  /** What the text lacks, such as "Écrivez le texte de la publication.", under the editor. */
  error?: string;
  /** Media of the post, in their order, under the text; none by default. */
  media?: readonly MediaResponse[];
  /** Called by the media buttons, to open the dialog of the library; without it, they do not show. */
  onAddMedia?: () => void;
  /** Id of "Ajouter une image ou une vidéo", which takes the focus when an image lacks a description. */
  mediaButtonId?: string;
  /** What the media lack, such as a description, under the editor. */
  mediaError?: string;
}

/** Media of a post that has none. */
const NO_MEDIA: readonly MediaResponse[] = [];

/**
 * "Contenu" section of the editor, from the Main mockup: the toolbar of the text, which inserts
 * emojis and links at the cursor, one text for every network, and under it a counter per network
 * of the post, which counts as that network does (a link counts 23 on X), the signature of its
 * accounts included, and turns red past its limit. The media of the post follow the text, with
 * "Ajouter un média" while the post shows fewer than 4. An error under the editor tells what the
 * text or the media lack to go out. A locked text shows no toolbar, and its media without a way to
 * add one.
 */
export function ContentCard({
  body = '',
  onBodyChange,
  networks = [],
  signatures,
  readOnly = false,
  id,
  error,
  media = NO_MEDIA,
  onAddMedia,
  mediaButtonId,
  mediaError,
}: ContentCardProps) {
  const generatedId = useId();
  const errorId = useId();
  const mediaErrorId = useId();
  const textAreaId = id ?? generatedId;
  const isInvalid = error !== undefined && error.trim() !== '';
  const hasMediaError = mediaError !== undefined && mediaError.trim() !== '';
  const canAddMedia = !readOnly && onAddMedia !== undefined && media.length < POST_MEDIA_MAX_COUNT;
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const insert = useTextInsertion({ textAreaRef, body, onBodyChange });

  return (
    <Card>
      <div className={styles.head}>
        <label htmlFor={textAreaId} className={styles.label}>
          {COMPOSE_TEXTS.contentLabel}
        </label>
        <span className={styles.hint}>{COMPOSE_TEXTS.contentHint}</span>
      </div>
      <div className={isInvalid ? styles.editorInvalid : styles.editor}>
        {!readOnly && (
          <TextToolbar
            onInsert={insert}
            onAddMedia={onAddMedia}
            mediaButtonId={mediaButtonId}
            mediaErrorId={hasMediaError ? mediaErrorId : undefined}
          />
        )}
        <textarea
          ref={textAreaRef}
          id={textAreaId}
          rows={CONTENT_ROWS}
          value={body}
          readOnly={readOnly}
          aria-invalid={isInvalid ? true : undefined}
          aria-describedby={isInvalid ? errorId : undefined}
          onChange={(event) => onBodyChange?.(event.target.value)}
          className={styles.textArea}
        />
        <MediaRow media={media} canAdd={canAddMedia} onAdd={onAddMedia} />
      </div>
      <FieldError id={errorId} message={error} />
      <FieldError id={mediaErrorId} message={mediaError} />
      {networks.length > 0 && (
        <div className={styles.counters}>
          {networks.map((network) => (
            <CharCounter
              key={network}
              network={network}
              count={countSignedCharacters({ text: body, network, signatures })}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
