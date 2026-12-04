import { vars } from '@fanal/tokens';
import { getOverLimitSentence, NETWORKS } from '@fanal/ui';
import { useRef } from 'react';

import type { AccountResponse, Network } from '../../../../api/types';
import { getInitials } from '../../../../components/Avatar/utils';
import { COMPOSE_TEXTS, FULL_PREVIEW_TEXTS } from '../../constants/texts';
import { countCharacters } from '../../utils/characterCount';
import { useIsTextCut } from './hooks/useIsTextCut/useIsTextCut';
import * as styles from './PreviewPost.css';

/** Props of {@link PreviewPost}. */
export interface PreviewPostProps {
  /** Text of the post; empty by default. */
  body?: string;
  /** Account that the post goes out from; without one, the post renders nothing. */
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
   * Lines of the text that the post shows before cutting it with "… voir plus", as a network
   * does. A missing, zero or negative value shows the whole text.
   */
  maxLines?: number;
  /**
   * Whether the post tells a text too long for the network under it.
   *
   * @default true
   */
  showsOverLimit?: boolean;
  /** Class added to the post, such as a background. */
  className?: string;
}

/**
 * Post as a network could show it, from the Main and FullPreview mockups: the initials, name
 * and handle of the account, when it goes out, the text, the sentence that tells a text too
 * long, and the actions of a network. A number of lines cuts the text, followed by
 * "… voir plus" once it is cut. Screen readers read the whole text, without "… voir plus".
 */
export function PreviewPost({
  body = '',
  account,
  network,
  when = COMPOSE_TEXTS.previewWhen,
  maxLines,
  showsOverLimit = true,
  className,
}: PreviewPostProps) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const hasLineLimit = maxLines !== undefined && maxLines > 0;
  const isCut = useIsTextCut({ elementRef: textRef, watch: `${body}|${String(maxLines)}` });

  if (!account || !network) {
    return null;
  }

  const overLimitSentence = getOverLimitSentence({
    count: countCharacters({ text: body, network }),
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
        className={styles.text}
        style={
          hasLineLimit
            ? { maxHeight: `calc(${String(maxLines)} * ${vars.text.bodyLg.lineHeight})` }
            : undefined
        }
      >
        {body}
      </p>
      {hasLineLimit && isCut && (
        <span aria-hidden="true" className={styles.more}>
          {FULL_PREVIEW_TEXTS.more}
        </span>
      )}
      {showsOverLimit && overLimitSentence && (
        <p className={styles.overLimit}>{overLimitSentence}</p>
      )}
      <div className={styles.actions}>
        {COMPOSE_TEXTS.previewActions.map((action) => (
          <span key={action}>{action}</span>
        ))}
      </div>
    </article>
  );
}
