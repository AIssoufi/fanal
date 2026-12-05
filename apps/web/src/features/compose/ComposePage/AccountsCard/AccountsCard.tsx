import { AccountChip, Card } from '@fanal/ui';

import { useId } from 'react';

import type { AccountResponse } from '../../../../api/types';
import { COMPOSE_TEXTS } from '../../constants/texts';
import { formatSelectedLabel, getChosenAccounts } from '../../utils/accounts';
import { FieldError } from '../FieldError/FieldError';
import * as styles from './AccountsCard.css';

/** Props of {@link AccountsCard}. */
export interface AccountsCardProps {
  /** Accounts of the workspace, in the order of `GET /accounts`; none by default. */
  accounts?: readonly AccountResponse[];
  /** Ids of the accounts of the post; none by default. */
  selectedIds?: readonly string[];
  /** Called with the id of an account that the user adds or removes. */
  onToggle?: (accountId: string) => void;
  /**
   * Whether the choice is locked, for a viewer or a post that left the drafts.
   *
   * @default false
   */
  disabled?: boolean;
  /** Id of the group of chips, which the editor focuses when the choice lacks an account. */
  id?: string;
  /** What the choice lacks, such as "Choisissez au moins un compte.", under the chips. */
  error?: string;
}

/**
 * "Publier sur" section of the editor, from the Main mockup: one chip per account of the
 * workspace, pressed when the post goes out on it, and the number of accounts chosen. On a phone,
 * the chips scroll on one row, as in the MobileCompose mockup. An error
 * under the chips tells what the choice lacks to go out.
 */
export function AccountsCard({
  accounts = [],
  selectedIds = [],
  onToggle,
  disabled = false,
  id,
  error,
}: AccountsCardProps) {
  const errorId = useId();
  const chosen = getChosenAccounts({ accounts, accountIds: selectedIds });
  const selected = new Set(selectedIds);

  return (
    <Card title={COMPOSE_TEXTS.accountsTitle} meta={formatSelectedLabel(chosen.length)}>
      <div
        id={id}
        role="group"
        aria-label={COMPOSE_TEXTS.accountsTitle}
        aria-describedby={error ? errorId : undefined}
        className={styles.grid}
      >
        {accounts.map((account) => (
          <AccountChip
            key={account.id}
            name={account.display_name}
            network={account.network}
            handle={account.handle}
            selected={selected.has(account.id)}
            disabled={disabled}
            onSelectedChange={() => onToggle?.(account.id)}
            className={styles.chip}
          />
        ))}
      </div>
      <FieldError id={errorId} message={error} />
    </Card>
  );
}
