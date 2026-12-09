import { type ReactNode, useRef } from 'react';

import { DocIcon } from '../../../../components/DocIcon/DocIcon';
import { visuallyHidden } from '../../../../../styles/visuallyHidden.css';
import * as styles from './CodeBlock.css';
import { COPY_ANNOUNCEMENTS, COPY_BUTTON_LABELS } from './constants';
import { useClipboardCopy } from './hooks/useClipboardCopy/useClipboardCopy';
import { useSourceText } from './hooks/useSourceText/useSourceText';
import { selectContents } from './utils/selection';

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
 * announces to screen readers. When the browser refuses the copy or has no clipboard, it says
 * « Copie impossible » the same way, and the code gets selected, so that Ctrl+C or Cmd+C copies it.
 * Storybook keeps computing the code; its own block, with its English « Copy », stays hidden.
 * Nothing shows while the source has no text.
 */
export function CodeBlock({ source }: CodeBlockProps) {
  const sourceRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);
  const code = useSourceText(sourceRef);
  const { status, copy } = useClipboardCopy();
  const hasCode = code.trim() !== '';

  const copyCode = async () => {
    const isWritten = await copy(code);
    if (!isWritten) {
      selectContents(codeRef.current);
    }
  };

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
              void copyCode();
            }}
          >
            <DocIcon name="copy" className={styles.copyIcon} />
            {COPY_BUTTON_LABELS[status]}
          </button>
          <pre ref={codeRef} className={styles.code}>
            {code}
          </pre>
        </>
      )}
      <span role="status" aria-live="polite" className={visuallyHidden}>
        {COPY_ANNOUNCEMENTS[status]}
      </span>
    </div>
  );
}
