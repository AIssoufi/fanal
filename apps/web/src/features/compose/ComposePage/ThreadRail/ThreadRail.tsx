import * as styles from './ThreadRail.css';

/** Props of {@link ThreadRail}. */
export interface ThreadRailProps {
  /**
   * Number of the message, from 1. A value that is not a whole number above 0 shows 1.
   *
   * @default 1
   */
  number?: number;
  /**
   * Whether it is the text of the post, drawn dark.
   *
   * @default false
   */
  isMain?: boolean;
  /**
   * Whether a message follows, which the line links to.
   *
   * @default false
   */
  hasNext?: boolean;
}

/** First number that a message shows. */
const FIRST_NUMBER = 1;

/**
 * Number of a message of a thread, with the line down to the next one, from the Main and Thread
 * mockups. It is hidden from screen readers: the label of the message tells its rank.
 */
export function ThreadRail({
  number = FIRST_NUMBER,
  isMain = false,
  hasNext = false,
}: ThreadRailProps) {
  const isNumber = Number.isInteger(number) && number >= FIRST_NUMBER;

  return (
    <div aria-hidden="true" className={styles.rail}>
      <span className={styles.numberRecipe({ main: isMain })}>
        {String(isNumber ? number : FIRST_NUMBER)}
      </span>
      {hasNext && <span data-testid="thread-line" className={styles.line} />}
    </div>
  );
}
