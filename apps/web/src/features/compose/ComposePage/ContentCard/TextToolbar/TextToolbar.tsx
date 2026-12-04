import { IconButton } from '@fanal/ui';
import { useRef, useState } from 'react';

import { TOOLBAR_TEXTS } from '../../../constants/texts';
import { FORMAT_BUTTONS } from './constants';
import { EmojiPanel } from './EmojiPanel/EmojiPanel';
import { LinkPanel } from './LinkPanel/LinkPanel';
import * as styles from './TextToolbar.css';
import type { ToolbarPanel } from './types';

/** Props of {@link TextToolbar}. */
export interface TextToolbarProps {
  /** Called with what to insert in the text, an emoji or the address of a link. */
  onInsert?: (token: string) => void;
}

/**
 * Toolbar of the text of the editor, from the Main mockup: bold, italic and underline, then the
 * frequent emojis and a link, each in a panel under the buttons. Choosing an emoji or a link
 * inserts it at the cursor and closes the panel; Escape and "Annuler" close it and give the focus
 * back to its button.
 *
 * Bold, italic and underline stay disabled while their behavior is to define, since the networks
 * publish plain text. The media, the hashtags and the mentions come with T12 and T10f.
 */
export function TextToolbar({ onInsert }: TextToolbarProps) {
  const [openPanel, setOpenPanel] = useState<ToolbarPanel | null>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const linkButtonRef = useRef<HTMLButtonElement>(null);

  /** Opens a panel, or closes it when it is already open. */
  function togglePanel(panel: ToolbarPanel) {
    setOpenPanel((current) => (current === panel ? null : panel));
  }

  /** Closes the panel open, then gives the focus back to its button. */
  function closePanel() {
    const button = openPanel === 'emoji' ? emojiButtonRef.current : linkButtonRef.current;
    setOpenPanel(null);
    button?.focus();
  }

  /** Inserts the token in the text, once the panel is closed. */
  function insert(token: string) {
    setOpenPanel(null);
    onInsert?.(token);
  }

  return (
    <>
      <div className={styles.toolbar}>
        {FORMAT_BUTTONS.map(({ format, label, glyph }) => (
          <IconButton key={format} label={label} disabled>
            <span aria-hidden="true" className={styles.glyph[format]}>
              {glyph}
            </span>
          </IconButton>
        ))}
        <span aria-hidden="true" className={styles.separator} />
        <IconButton
          ref={emojiButtonRef}
          label={TOOLBAR_TEXTS.emoji}
          icon="emoji"
          aria-expanded={openPanel === 'emoji'}
          className={styles.toggle}
          onClick={() => {
            togglePanel('emoji');
          }}
        />
        <IconButton
          ref={linkButtonRef}
          label={TOOLBAR_TEXTS.link}
          icon="link"
          aria-expanded={openPanel === 'link'}
          className={styles.toggle}
          onClick={() => {
            togglePanel('link');
          }}
        />
      </div>
      {openPanel === 'emoji' && <EmojiPanel onInsert={insert} onClose={closePanel} />}
      {openPanel === 'link' && <LinkPanel onInsert={insert} onClose={closePanel} />}
    </>
  );
}
