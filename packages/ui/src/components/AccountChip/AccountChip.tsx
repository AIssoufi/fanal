import type { ComponentPropsWithRef, MouseEvent } from 'react';

import type { Network } from '../../constants/networks';
import { joinClassNames } from '../../utils/classNames';
import { isNetwork } from '../../utils/networks';
import { Icon } from '../Icon/Icon';
import { NetworkBadge } from '../NetworkBadge/NetworkBadge';
import * as styles from './AccountChip.css';
import { formatAccountMeta } from './utils';

/** Props of {@link AccountChip}: its own, then those of the native `<button>`. */
export interface AccountChipProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'aria-pressed' | 'type'
> {
  /** Name of the account, such as "Maison Lumen". */
  name?: string;
  /** Network of the account. An unknown network renders nothing. */
  network?: Network;
  /** Handle of the account, such as "@maisonlumen". */
  handle?: string;
  /**
   * Whether the account is selected, with an accent outline and a check mark.
   *
   * @default false
   */
  selected?: boolean;
  /** Called with the new selection when the chip is pressed. */
  onSelectedChange?: (selected: boolean) => void;
}

/**
 * Selectable chip of a social account: its network badge, its name, and its network and handle.
 * A toggle button (`aria-pressed`) that the caller keeps in sync through `onSelectedChange`.
 */
export function AccountChip({
  name,
  network,
  handle,
  selected = false,
  onSelectedChange,
  onClick,
  className,
  ...buttonProps
}: AccountChipProps) {
  if (!isNetwork(network)) {
    return null;
  }

  /** Runs the caller's click handler, then toggles the selection. */
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    onSelectedChange?.(!selected);
  }

  return (
    <button
      {...buttonProps}
      type="button"
      aria-pressed={selected}
      className={joinClassNames([styles.chip, className])}
      onClick={handleClick}
    >
      <NetworkBadge network={network} />
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        {/* The space keeps the accessible name readable; the column layout hides it. */}{' '}
        <span className={styles.meta}>{formatAccountMeta({ network, handle })}</span>
      </span>
      <Icon name="check" className={styles.check} />
    </button>
  );
}
