import { type ReactNode, useId, useState } from 'react';

import { DocIcon } from '../../../components/DocIcon/DocIcon';
import { PREVIEW_TEXTS } from '../constants';
import { CodeBlock } from './CodeBlock/CodeBlock';
import * as styles from './StoryPreview.css';

/** Props of {@link StoryPreview}. */
export interface StoryPreviewProps {
  /** The main story, rendered. */
  story?: ReactNode;
  /**
   * Element that renders its code in a `pre`, such as the `Source` block of Storybook: its text
   * shows in a block of our own under the bar, on demand. The button is left out without it.
   */
  code?: ReactNode;
}

/**
 * Frame of the main story at the top of the page of a component (SbButtonDocs mockup): the story
 * on the page ground, then a bar with the theme of the page and « Afficher le code », which shows
 * or hides its code under the bar, with « Copier ».
 */
export function StoryPreview({ story, code }: StoryPreviewProps) {
  const [isCodeShown, setIsCodeShown] = useState(false);
  const codeId = useId();
  const hasCode = code !== undefined && code !== null;

  return (
    <div className={styles.frame}>
      <div className={styles.stage}>{story}</div>
      <div className={styles.bar}>
        <span className={styles.theme}>{PREVIEW_TEXTS.theme}</span>
        {hasCode && (
          <button
            type="button"
            className={styles.codeButton}
            aria-expanded={isCodeShown}
            aria-controls={codeId}
            onClick={() => {
              setIsCodeShown((shown) => !shown);
            }}
          >
            <DocIcon name="code" className={styles.codeIcon} />
            {isCodeShown ? PREVIEW_TEXTS.hideCode : PREVIEW_TEXTS.showCode}
          </button>
        )}
      </div>
      {hasCode && (
        <div id={codeId} hidden={!isCodeShown}>
          <CodeBlock source={code} />
        </div>
      )}
    </div>
  );
}
