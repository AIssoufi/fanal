import { type ReactNode, useRef } from 'react';

import { DocIcon } from '../../../../components/DocIcon/DocIcon';
import { visuallyHidden } from '../../../../../styles/visuallyHidden.css';
import { PREVIEW_TEXTS } from '../../constants';
import * as styles from './CodeBlock.css';
import { useClipboardCopy } from './hooks/useClipboardCopy/useClipboardCopy';
import { useSourceText } from './hooks/useSourceText/useSourceText';

/** Props of {@link CodeBlock}. */
export interface CodeBlockProps {
  /**
   * Element that renders the code as the text of a `pre`, such as the `Source` block of
   * Storybook. It renders out of sight: the block shows its text only.
   */
  source?: ReactNode;
}

/**
 * The code of the main story, under the bar of its frame (SbButtonDocs mockup, open state): the
 * text of `source` on the dark of the navigation, wrapped, with « Copier » at the top right. The
 * button copies that text as it is, then says « Copié » for two seconds, which the page also
 * announces to screen readers. Storybook keeps computing the code; its own block, with its
 * English « Copy », stays hidden. Nothing shows while the source has no text.
 */
export function CodeBlock({ source }: CodeBlockProps) {
  const sourceRef = useRef<HTMLDivElement>(null);
  const code = useSourceText(sourceRef);
  const { isCopied, copy } = useClipboardCopy();
  const hasCode = code.trim() !== '';

  return (
    <div className={styles.block}>
      <div ref={sourceRef} hidden>
        {source}
      </div>
      {hasCode && (
        <>
          <button
            type="button"
            className={styles.copyButton}
            onClick={() => {
              void copy(code);
            }}
          >
            <DocIcon name="copy" className={styles.copyIcon} />
            {isCopied ? PREVIEW_TEXTS.copied : PREVIEW_TEXTS.copy}
          </button>
          <pre className={styles.code}>{code}</pre>
        </>
      )}
      <span role="status" aria-live="polite" className={visuallyHidden}>
        {isCopied ? PREVIEW_TEXTS.copied : ''}
      </span>
    </div>
  );
}
