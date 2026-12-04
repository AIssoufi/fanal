import type { KeyboardEvent } from 'react';

import { FREQUENT_EMOJIS, TOOLBAR_TEXTS } from '../../../../constants/texts';
import * as styles from './EmojiPanel.css';

/** Props of {@link EmojiPanel}. */
export interface EmojiPanelProps {
  /** Called with the emoji chosen. */
  onInsert?: (emoji: string) => void;
  /** Called on Escape, to close the panel. */
  onClose?: () => void;
}

/**
 * Panel of the frequent emojis, from the Main mockup: one button per emoji, named for screen
 * readers and in a tooltip. A click inserts the emoji in the text.
 */
export function EmojiPanel({ onInsert, onClose }: EmojiPanelProps) {
  /** Closes the panel on Escape. */
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose?.();
    }
  }

  return (
    <div
      role="group"
      aria-label={TOOLBAR_TEXTS.emojisLabel}
      className={styles.panel}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.caption}>{TOOLBAR_TEXTS.emojisCaption}</span>
      <div className={styles.emojis}>
        {FREQUENT_EMOJIS.map(({ char, label }) => (
          <button
            key={char}
            type="button"
            aria-label={label}
            title={label}
            className={styles.emoji}
            onClick={() => onInsert?.(char)}
          >
            {char}
          </button>
        ))}
      </div>
    </div>
  );
}
