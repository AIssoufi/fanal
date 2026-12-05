import { Icon } from '@fanal/ui';

import { ACCOUNTS_TEXTS } from '../../constants/texts';
import * as styles from './AddAccountTile.css';

/** Props of {@link AddAccountTile}. */
export interface AddAccountTileProps {
  /** Called when the admin chooses to add an account, to open the ConnectAccount dialog. */
  onClick?: () => void;
}

/**
 * Dashed tile « Ajouter un compte » of the Accounts mockup, after the cards of the accounts, with
 * the networks that Fanal publishes to. Its whole text names it, as voice control reads it; the
 * space between its lines keeps the words apart in that name. For the admins only, who connect
 * the accounts.
 */
export function AddAccountTile({ onClick }: AddAccountTileProps) {
  return (
    <button type="button" className={styles.tile} onClick={onClick}>
      <Icon name="plus" className={styles.icon} />
      {ACCOUNTS_TEXTS.add} <span className={styles.networks}>{ACCOUNTS_TEXTS.addNetworks}</span>
    </button>
  );
}
