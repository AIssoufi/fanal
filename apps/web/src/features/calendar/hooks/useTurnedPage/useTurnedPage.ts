import { useState } from 'react';

/** Parameters of {@link useTurnedPage}. */
export interface UseTurnedPageParams {
  /** Day of the address, whose page shows, `YYYY-MM-DD`. */
  day: string;
  /** Names the month or the week of a day, the same for all its days. */
  getPageKey: (day: string) => string | undefined;
}

/** What {@link useTurnedPage} gives the calendar. */
export interface UseTurnedPageResult {
  /** Day whose month or week shows: that of the address, or that of the page turned to. */
  shownDay: string;
  /** Shows the page of a day for the time of a drag, without a visit. */
  turnTo: (day: string) => void;
  /** Shows the page of the address again. */
  putBack: () => void;
  /**
   * Visits the page turned to, with the function given, and shows it meanwhile. Nothing is visited
   * when the page is that of the address.
   */
  keep: (visit: (day: string) => Promise<void>) => void;
}

/** A page turned to during a drag. */
interface TurnedPage {
  /** Day of the address when the page turned. */
  from: string;
  /** Day of the page turned to. */
  day: string;
}

/**
 * Turns the months or the weeks under a post held. They stay out of the address and of the history
 * of the browser until the post is dropped there: when nothing moves, the first page shows again at
 * once, and « Précédent » does as if there had been no drag (designer's decision, #223).
 *
 * @param params The day of the address and what tells its page from the others.
 * @returns The day whose page shows, and how to turn, put back and keep it.
 */
export function useTurnedPage({ day, getPageKey }: UseTurnedPageParams): UseTurnedPageResult {
  const [turned, setTurned] = useState<TurnedPage>();
  // The address may go elsewhere meanwhile, such as with « Précédent »: it wins.
  const isCurrent = turned?.from === day;
  const shownDay = isCurrent ? turned.day : day;

  const putBack = () => {
    setTurned(undefined);
  };

  return {
    shownDay,
    turnTo: (next) => {
      setTurned({ from: day, day: next });
    },
    putBack,
    keep: (visit) => {
      const isSamePage = getPageKey(shownDay) === getPageKey(day);
      if (isSamePage) {
        putBack();
        return;
      }
      void visit(shownDay).then(putBack);
    },
  };
}
