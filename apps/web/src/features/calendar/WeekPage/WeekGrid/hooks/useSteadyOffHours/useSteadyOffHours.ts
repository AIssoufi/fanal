import { useState } from 'react';

import type { OffHoursCounts } from '../../../../utils/weekLayout';

/** Parameters of {@link useSteadyOffHours}. */
export interface UseSteadyOffHoursParams {
  /** Posts that each row out of the hours stacks now. */
  counts: OffHoursCounts;
  /** Names the posts shown: another week, or a week that finishes loading, has another name. */
  pageKey: string;
  /** Whether a post is held over the week. */
  isHeld: boolean;
}

/**
 * Keeps the rows out of the hours as they are while a post is held, so that the grid never shifts
 * under it: a post read again, or a move that fails meanwhile, waits for the end of the drag. A week
 * turned to brings its own rows.
 *
 * @param params The rows, the week and whether a post is held.
 * @returns The rows to show.
 */
export function useSteadyOffHours({
  counts,
  pageKey,
  isHeld,
}: UseSteadyOffHoursParams): OffHoursCounts {
  const [kept, setKept] = useState({ counts, pageKey });
  const isKept = isHeld && kept.pageKey === pageKey;
  if (isKept) {
    return kept.counts;
  }
  const areCountsSame = kept.counts.before === counts.before && kept.counts.after === counts.after;
  const isSame = kept.pageKey === pageKey && areCountsSame;
  if (!isSame) {
    setKept({ counts, pageKey });
  }
  return counts;
}
