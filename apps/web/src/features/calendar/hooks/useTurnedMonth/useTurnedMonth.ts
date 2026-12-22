import { useState } from 'react';

/** Characters of the month in a day, `YYYY-MM`. */
const MONTH_LENGTH = 7;

/** Parameters of {@link useTurnedMonth}. */
export interface UseTurnedMonthParams {
  /** Day of the page, whose month shows, `YYYY-MM-DD`. */
  day: string;
  /** Goes to the month of a day, as a visit of the page. */
  onKeep: (day: string) => Promise<void>;
}

/** What {@link useTurnedMonth} gives the calendar. */
export interface UseTurnedMonthResult {
  /** Day whose month shows: that of the page, or that of the month turned to. */
  shownDay: string;
  /** Shows the month of a day for the time of a drag, without a visit of the page. */
  turnTo: (day: string) => void;
  /** Shows the month of the page again. */
  putBack: () => void;
  /** Makes the month turned to that of the page. */
  keep: () => void;
}

/** A month turned to during a drag. */
interface TurnedMonth {
  /** Day of the page when the month turned. */
  from: string;
  /** Day of the month turned to. */
  day: string;
}

/**
 * Turns the months under a post held. They stay out of the address and of the history of the browser
 * until the post is dropped there: when nothing moves, the first month shows again at once, and
 * « Précédent » does as if there had been no drag (designer's decision, #223).
 *
 * @param params The day of the page and how to visit another one.
 * @returns The day whose month shows, and how to turn, put back and keep it.
 */
export function useTurnedMonth({ day, onKeep }: UseTurnedMonthParams): UseTurnedMonthResult {
  const [turned, setTurned] = useState<TurnedMonth>();
  // The page may go elsewhere meanwhile, such as with « Précédent »: it wins.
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
    keep: () => {
      const isSameMonth = shownDay.slice(0, MONTH_LENGTH) === day.slice(0, MONTH_LENGTH);
      if (isSameMonth) {
        putBack();
        return;
      }
      void onKeep(shownDay).then(putBack);
    },
  };
}
