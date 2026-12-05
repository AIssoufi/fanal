import { Button, SegmentedControl, useModalDialog } from '@fanal/ui';
import { type SyntheticEvent, useId, useRef, useState } from 'react';

import type { AccountResponse, MediaResponse } from '../../../../api/types';
import { COMPOSE_TEXTS, DEVICE_OPTIONS, FULL_PREVIEW_TEXTS } from '../../constants/texts';
import { DEFAULT_COMPOSE_MODE } from '../../store/constants';
import type { ComposeMode } from '../../store/types';
import { getNetworksOf } from '../../utils/accounts';
import { getFullPreviewSubtitle, getPreviewWhen } from '../../utils/schedule';
import { DEFAULT_DEVICE } from './constants';
import * as styles from './FullPreview.css';
import { NetworkPreview } from './NetworkPreview/NetworkPreview';
import type { PreviewDevice } from './types';

/** Props of {@link FullPreview}. */
export interface FullPreviewProps {
  /**
   * Whether the preview is open, over the whole window.
   *
   * @default false
   */
  open?: boolean;
  /** Called when the user goes back, by the button of the header or Escape. */
  onClose?: () => void;
  /**
   * Label of the button that goes back, to the screen that opened the preview.
   *
   * @default 'Retour à l’édition'
   */
  backLabel?: string;
  /** Text of the post; empty by default. */
  body?: string;
  /**
   * Messages of the thread, the text included, which the note of X tells from two.
   *
   * @default 1
   */
  messageCount?: number;
  /** Accounts of the post, in the order of the workspace; none by default. */
  accounts?: readonly AccountResponse[];
  /** Media of the post, in their order: each post shows the first one. None by default. */
  media?: readonly MediaResponse[];
  /**
   * Mode of "Programmation", which tells when the post goes out.
   *
   * @default 'schedule'
   */
  mode?: ComposeMode;
  /** Planned day, `YYYY-MM-DD`; empty by default. */
  date?: string;
  /** Planned time, `HH:MM`; empty by default. */
  time?: string;
  /** Label of the primary action of the mode, such as "Programmer"; none for a reader. */
  primaryLabel?: string;
  /** Called by the primary action. */
  onPrimary?: () => void;
  /**
   * Whether the primary action waits, such as while the post is sent.
   *
   * @default false
   */
  primaryDisabled?: boolean;
}

/**
 * Full preview of a post, from the FullPreview mockup: over the whole window, one column per
 * network of the post, as a computer or a phone could show it, with its count, the lines that
 * the network shows and a note on how it cuts the text. "Retour à l’édition" and Escape go back
 * to the editor, or to the screen that opened it under its own label, such as the calendar; the
 * primary action of the mode stays at hand. Its content renders only while it
 * is open.
 */
export function FullPreview({
  open = false,
  onClose,
  backLabel = FULL_PREVIEW_TEXTS.back,
  body = '',
  messageCount = 1,
  accounts = [],
  media,
  mode = DEFAULT_COMPOSE_MODE,
  date = '',
  time = '',
  primaryLabel,
  onPrimary,
  primaryDisabled = false,
}: FullPreviewProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [device, setDevice] = useState<PreviewDevice>(DEFAULT_DEVICE);
  const { isOwnClose } = useModalDialog({ dialogRef, open });

  const when = getPreviewWhen({ mode, date, time });
  const networks = getNetworksOf(accounts);

  /** Keeps the dialog open on Escape, and lets the editor close it. */
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose?.();
  }

  /** Tells the editor about a dialog that closed by itself, not through its `open` state. */
  function handleNativeClose() {
    const isAskedByBrowser = !isOwnClose();
    if (open && isAskedByBrowser) {
      onClose?.();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={styles.dialog}
      onCancel={handleCancel}
      onClose={handleNativeClose}
    >
      {open && (
        <>
          <header className={styles.header}>
            <div className={styles.start}>
              <Button icon="chevronLeft" onClick={onClose}>
                {backLabel}
              </Button>
              <div className={styles.titles}>
                <h2 id={titleId} className={styles.title}>
                  {FULL_PREVIEW_TEXTS.title}
                </h2>
                <span className={styles.subtitle}>
                  {getFullPreviewSubtitle({ mode, date, time, accountCount: accounts.length })}
                </span>
              </div>
            </div>
            <div className={styles.end}>
              <SegmentedControl
                label={FULL_PREVIEW_TEXTS.devicesLabel}
                options={DEVICE_OPTIONS}
                value={device}
                onChange={setDevice}
              />
              {primaryLabel && (
                <Button variant="primary" disabled={primaryDisabled} onClick={onPrimary}>
                  {primaryLabel}
                </Button>
              )}
            </div>
          </header>
          <div className={styles.networks}>
            {networks.length === 0 ? (
              <p className={styles.empty}>{COMPOSE_TEXTS.previewEmpty}</p>
            ) : (
              networks.map((network) => (
                <NetworkPreview
                  key={network}
                  network={network}
                  account={accounts.find((account) => account.network === network)}
                  body={body}
                  messageCount={messageCount}
                  when={when}
                  device={device}
                  media={media}
                />
              ))
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
