import { Button, TextField } from '@fanal/ui';
import { type KeyboardEvent, type SyntheticEvent, useEffect, useRef, useState } from 'react';

import { TOOLBAR_TEXTS } from '../../../../constants/texts';
import * as styles from './LinkPanel.css';

/** Props of {@link LinkPanel}. */
export interface LinkPanelProps {
  /** Called with the address typed, trimmed. */
  onInsert?: (address: string) => void;
  /** Called by "Annuler" and Escape, to close the panel. */
  onClose?: () => void;
}

/**
 * Panel of a link, from the Main mockup: the address of the link, "Insérer le lien" and
 * "Annuler", and how X counts a link. The field takes the focus when the panel opens; Enter
 * inserts the link. The address is inserted as typed: X counts 23 characters only for an
 * `http://` or `https://` link.
 */
export function LinkPanel({ onInsert, onClose }: LinkPanelProps) {
  const [address, setAddress] = useState('');
  const fieldRef = useRef<HTMLInputElement>(null);
  const trimmedAddress = address.trim();
  const isBlank = trimmedAddress === '';

  useEffect(() => {
    fieldRef.current?.focus();
  }, []);

  /** Inserts the address, unless it is blank. */
  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isBlank) {
      onInsert?.(trimmedAddress);
    }
  }

  /** Closes the panel on Escape. */
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose?.();
    }
  }

  return (
    <form
      noValidate
      aria-label={TOOLBAR_TEXTS.link}
      className={styles.panel}
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <TextField
        ref={fieldRef}
        label={TOOLBAR_TEXTS.linkLabel}
        type="url"
        inputMode="url"
        placeholder={TOOLBAR_TEXTS.linkPlaceholder}
        value={address}
        onChange={(event) => {
          setAddress(event.target.value);
        }}
        className={styles.field}
      />
      <Button type="submit" variant="primary" disabled={isBlank}>
        {TOOLBAR_TEXTS.insertLink}
      </Button>
      <Button onClick={onClose}>{TOOLBAR_TEXTS.cancel}</Button>
      <p className={styles.note}>{TOOLBAR_TEXTS.linkNote}</p>
    </form>
  );
}
