import { getOverLimitSentence, NETWORKS } from '@fanal/ui';
import { type CSSProperties, useRef } from 'react';

import type { AccountResponse, MediaResponse, Network } from '../../../../api/types';
import { getInitials } from '../../../../components/Avatar/utils';
import { COMPOSE_TEXTS, FULL_PREVIEW_TEXTS } from '../../constants/texts';
import { countCharacters } from '../../utils/characterCount';
import { getAccountSignature, signText } from '../../utils/signature';
import { MediaThumbnail } from '../MediaThumbnail/MediaThumbnail';
import { PREVIEW_LINES_PROPERTY, PREVIEW_MEDIA_HEIGHTS } from './constants';
import { useIsTextCut } from './hooks/useIsTextCut/useIsTextCut';
import * as styles from './PreviewPost.css';
import type { PreviewMediaSize } from './types';

/** Media of a post that has none. */
const NO_MEDIA: readonly MediaResponse[] = [];

/** Props of {@link PreviewPost}. */
export interface PreviewPostProps {
  /** Text of the post; empty by default. */
  body?: string;
  /**
   * Account that the post goes out from, whose signature ends the text; without one, the post
   * renders nothing.
   */
  account?: AccountResponse;
  /** Network of the preview, which sets the limit of the text; without one, nothing renders. */
  network?: Network;
  /**
   * When the post goes out, after the handle: "à l’instant", "10 déc. à 09 h 30".
   *
   * @default 'brouillon'
   */
  when?: string;
  /**
   * Lines of the text that the post shows before cutting it with an ellipsis and "… voir plus", as
   * a network does. A missing value, or one that is not a positive whole number, shows the whole
   * text.
   */
  maxLines?: number;
  /**
   * Whether the post tells a text too long for the network under it.
   *
   * @default true
   */
  showsOverLimit?: boolean;
  /** Media of the post, in their order: the first one shows under the text. None by default. */
  media?: readonly MediaResponse[];
  /**
   * Where the post shows, which sets the height of its media: the editor, or the full preview on
   * a phone or a computer. An unknown value takes the height of the editor.
   *
   * @default 'editor'
   */
  mediaSize?: PreviewMediaSize;
  /** Class added to the post, such as a background. */
  className?: string;
}

/**
 * Sets the number of lines of a cut text in its custom property, which React's types of a style
 * do not list.
 *
 * @param lines The number of lines.
 * @returns The inline style of the text.
 */
function toLinesStyle(lines: number): CSSProperties {
  return { [PREVIEW_LINES_PROPERTY]: String(lines) } as CSSProperties;
}

/**
 * Post as a network could show it, from the Main and FullPreview mockups: the initials, name
 * and handle of the account, when it goes out, the text, the sentence that tells a text too
 * long, the first media with its description, and the actions of a network. A number of lines
 * cuts the text with an ellipsis, followed by "… voir plus" once it is cut. Screen readers read the
 * whole text, without "… voir plus".
 */
export function PreviewPost({
  body = '',
  account,
  network,
  when = COMPOSE_TEXTS.previewWhen,
  maxLines,
  showsOverLimit = true,
  media = NO_MEDIA,
  mediaSize = 'editor',
  className,
}: PreviewPostProps) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const hasLineLimit = typeof maxLines === 'number' && Number.isInteger(maxLines) && maxLines > 0;
  const text = signText({ text: body, signature: getAccountSignature(account) });
  const isCut = useIsTextCut({ elementRef: textRef, watch: `${text}|${String(maxLines)}` });

  if (!account || !network) {
    return null;
  }

  const [firstMedia] = media;
  const isKnownMediaSize = Object.hasOwn(PREVIEW_MEDIA_HEIGHTS, mediaSize);
  const usableMediaSize = isKnownMediaSize ? mediaSize : 'editor';
  const overLimitSentence = getOverLimitSentence({
    count: countCharacters({ text, network }),
    limit: NETWORKS[network].characterLimit,
    network,
  });

  return (
    <article className={className ? `${styles.post} ${className}` : styles.post}>
      <div className={styles.author}>
        <span aria-hidden="true" className={styles.avatar}>
          {getInitials(account.display_name)}
        </span>
        <div className={styles.identity}>
          <span className={styles.name}>{account.display_name}</span>
          <span className={styles.handle}>
            {account.handle} · {when}
          </span>
        </div>
      </div>
      <p
        ref={textRef}
        className={hasLineLimit ? `${styles.text} ${styles.clampedText}` : styles.text}
        style={hasLineLimit ? toLinesStyle(maxLines) : undefined}
      >
        {text}
      </p>
      {hasLineLimit && isCut && (
        <span aria-hidden="true" className={styles.more}>
          {FULL_PREVIEW_TEXTS.more}
        </span>
      )}
      {showsOverLimit && overLimitSentence && (
        <p className={styles.overLimit}>{overLimitSentence}</p>
      )}
      {firstMedia && (
        <MediaThumbnail
          media={firstMedia}
          alt={firstMedia.alt_text ?? ''}
          className={styles.mediaRecipe({ size: usableMediaSize })}
        />
      )}
      <div className={styles.actions}>
        {COMPOSE_TEXTS.previewActions.map((action) => (
          <span key={action}>{action}</span>
        ))}
      </div>
    </article>
  );
}
