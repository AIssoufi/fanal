import { Icon, TextField } from '@fanal/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

import { mentionsQueryOptions } from '../../../../../../api/mentions';
import { Avatar } from '../../../../../../components/Avatar/Avatar';
import { TOOLBAR_TEXTS } from '../../../../constants/texts';
import { MENTION_PANEL_COUNT, MENTION_QUERY_MAX_LENGTH } from '../constants';
import * as styles from './MentionPanel.css';
import { formatMentionMeta } from './utils';

/** Props of {@link MentionPanel}. */
export interface MentionPanelProps {
  /** Called with the handle of the account chosen, such as `@villedelyon`. */
  onInsert?: (handle: string) => void;
  /** Called by Escape, to close the panel. */
  onClose?: () => void;
}

/**
 * Panel « Mentionner un compte » of the toolbar, from the Main mockup: a search by name or handle,
 * focused at once, then the accounts of the directory that answer it (`GET /mentions`), each with
 * its initials, its name, its handle and its network. Choosing one inserts its handle; Escape
 * closes the panel. The accounts found stay shown while the next search loads; an empty answer
 * says « Aucun compte trouvé. », a failed one offers « Réessayer ».
 */
export function MentionPanel({ onInsert, onClose }: MentionPanelProps) {
  const [search, setSearch] = useState('');
  const fieldRef = useRef<HTMLInputElement>(null);
  const { data, isError, refetch } = useQuery({
    ...mentionsQueryOptions({ query: search.trim(), limit: MENTION_PANEL_COUNT }),
    placeholderData: keepPreviousData,
    throwOnError: false,
  });
  const accounts = data?.items ?? [];
  const showsLoadFailure = isError && !data;
  const showsNoAccount = data !== undefined && accounts.length === 0;

  useEffect(() => {
    fieldRef.current?.focus();
  }, []);

  /** Closes the panel on Escape, without closing what holds it. */
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose?.();
    }
  }

  return (
    <div
      role="group"
      aria-label={TOOLBAR_TEXTS.mention}
      aria-busy={data === undefined && !isError}
      className={styles.panel}
      onKeyDown={handleKeyDown}
    >
      <TextField
        ref={fieldRef}
        type="search"
        label={TOOLBAR_TEXTS.mentionSearch}
        placeholder={TOOLBAR_TEXTS.mentionPlaceholder}
        maxLength={MENTION_QUERY_MAX_LENGTH}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
      />
      {accounts.length > 0 && (
        <ul className={styles.accounts}>
          {accounts.map((account) => (
            <li key={account.handle}>
              <button
                type="button"
                className={styles.account}
                onClick={() => onInsert?.(account.handle)}
              >
                <Avatar name={account.name} size="sm" tone="tint" />
                <span className={styles.identity}>
                  <span className={styles.name}>{account.name}</span>{' '}
                  <span className={styles.meta}>{formatMentionMeta(account)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {showsNoAccount && <p className={styles.message}>{TOOLBAR_TEXTS.mentionsEmpty}</p>}
      {showsLoadFailure && (
        <p role="alert" className={styles.loadFailure}>
          <Icon name="alert" className={styles.loadFailureIcon} />
          {TOOLBAR_TEXTS.mentionsLoadFailed}{' '}
          <button type="button" className={styles.retry} onClick={() => void refetch()}>
            {TOOLBAR_TEXTS.retry}
          </button>
        </p>
      )}
    </div>
  );
}
