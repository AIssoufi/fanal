import type { Network } from '@fanal/ui';
import { useCallback, useState } from 'react';

/** What {@link useHiddenNetworks} gives the calendar. */
export interface UseHiddenNetworksResult {
  /** Networks that the filters hide; none when the page opens. */
  hidden: ReadonlySet<Network>;
  /** Hides a shown network, or shows a hidden one. */
  toggle: (network: Network) => void;
}

/**
 * Keeps the network filters of the calendar: every network shows when the page opens, and each
 * filter hides or shows its network.
 *
 * @returns The hidden networks and how to toggle one.
 */
export function useHiddenNetworks(): UseHiddenNetworksResult {
  const [hidden, setHidden] = useState<ReadonlySet<Network>>(() => new Set());
  const toggle = useCallback((network: Network) => {
    setHidden((current) => {
      const next = new Set(current);
      if (!next.delete(network)) {
        next.add(network);
      }
      return next;
    });
  }, []);
  return { hidden, toggle };
}
