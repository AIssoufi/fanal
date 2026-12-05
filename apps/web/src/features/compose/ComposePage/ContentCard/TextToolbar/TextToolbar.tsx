import { IconButton } from '@fanal/ui';
import { useRef, useState } from 'react';

import { TOOLBAR_TEXTS } from '../../../constants/texts';
import { FORMAT_BUTTONS, HASHTAG_GLYPH, MENTION_GLYPH } from './constants';
import { EmojiPanel } from './EmojiPanel/EmojiPanel';
import { HashtagPanel } from './HashtagPanel/HashtagPanel';
import { LinkPanel } from './LinkPanel/LinkPanel';
import { MentionPanel } from './MentionPanel/MentionPanel';
import * as styles from './TextToolbar.css';
import type { ToolbarPanel } from './types';

/** Props of {@link TextToolbar}. */
export interface TextToolbarProps {
  /**
   * Called with what to insert in the text: an emoji, the address of a link, a hashtag or the
   * handle of an account to mention.
   */
  onInsert?: (token: string) => void;
  /** Called by "Ajouter une image ou une vidéo"; without it, the button does not show. */
  onAddMedia?: () => void;
  /** Id of "Ajouter une image ou une vidéo", which takes the focus when an image lacks a description. */
  mediaButtonId?: string;
  /** Id of the message that tells what the media lack, which describes the button. */
  mediaErrorId?: string;
}

/**
 * Toolbar of the text of the editor, from the Main mockup: bold, italic and underline, then the
 * frequent emojis, the media, a link, the hashtags of the team and the mentions. The emojis, the
 * link, the hashtags and the mentions open a panel under the buttons: choosing one inserts it at
 * the cursor and closes the panel; Escape and "Annuler" close it and give the focus back to its
 * button. "Ajouter une image ou une vidéo" opens the dialog of the library.
 *
 * Bold, italic and underline stay unavailable, since the networks publish plain text: they keep
 * their place in the tab order and tell why on hover and to screen readers.
 */
export function TextToolbar({
  onInsert,
  onAddMedia,
  mediaButtonId,
  mediaErrorId,
}: TextToolbarProps) {
  const [openPanel, setOpenPanel] = useState<ToolbarPanel | null>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const linkButtonRef = useRef<HTMLButtonElement>(null);
  const hashtagButtonRef = useRef<HTMLButtonElement>(null);
  const mentionButtonRef = useRef<HTMLButtonElement>(null);
  const panelButtonRefs = {
    emoji: emojiButtonRef,
    link: linkButtonRef,
    hashtag: hashtagButtonRef,
    mention: mentionButtonRef,
  };

  /** Opens a panel, or closes it when it is already open. */
  function togglePanel(panel: ToolbarPanel) {
    setOpenPanel((current) => (current === panel ? null : panel));
  }

  /** Closes the panel open, then gives the focus back to its button. */
  function closePanel() {
    const button = openPanel === null ? null : panelButtonRefs[openPanel].current;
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
          <IconButton
            key={format}
            label={label}
            aria-disabled
            title={TOOLBAR_TEXTS.formatUnavailable}
          >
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
        {onAddMedia && (
          <IconButton
            id={mediaButtonId}
            label={TOOLBAR_TEXTS.media}
            icon="image"
            aria-haspopup="dialog"
            aria-describedby={mediaErrorId}
            onClick={() => {
              setOpenPanel(null);
              onAddMedia();
            }}
          />
        )}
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
        <IconButton
          ref={hashtagButtonRef}
          label={TOOLBAR_TEXTS.hashtag}
          aria-expanded={openPanel === 'hashtag'}
          className={styles.toggle}
          onClick={() => {
            togglePanel('hashtag');
          }}
        >
          <span aria-hidden="true" className={styles.mark}>
            {HASHTAG_GLYPH}
          </span>
        </IconButton>
        <IconButton
          ref={mentionButtonRef}
          label={TOOLBAR_TEXTS.mention}
          aria-expanded={openPanel === 'mention'}
          className={styles.toggle}
          onClick={() => {
            togglePanel('mention');
          }}
        >
          <span aria-hidden="true" className={styles.mark}>
            {MENTION_GLYPH}
          </span>
        </IconButton>
      </div>
      {openPanel === 'emoji' && <EmojiPanel onInsert={insert} onClose={closePanel} />}
      {openPanel === 'link' && <LinkPanel onInsert={insert} onClose={closePanel} />}
      {openPanel === 'hashtag' && <HashtagPanel onInsert={insert} onClose={closePanel} />}
      {openPanel === 'mention' && <MentionPanel onInsert={insert} onClose={closePanel} />}
    </>
  );
}
