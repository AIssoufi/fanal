import { STATS_TEXTS } from '../../constants/texts';
import { formatAccountsHint, formatCount, formatRate } from '../../utils/figures';
import * as styles from './KeyFigures.css';

/** Props of {@link KeyFigures}. */
export interface KeyFiguresProps {
  /** Posts published during the period, one per account. */
  posts?: number;
  /** Social accounts of the workspace, disconnected ones aside. */
  accounts?: number;
  /** Times the posts were shown during the period. */
  impressions?: number;
  /** Reactions, comments and shares of the posts during the period. */
  interactions?: number;
}

/**
 * The four key figures of the Stats mockup, each in a card with what it counts and how to read
 * it: posts, impressions, interactions and interaction rate. A missing figure reads 0. On a
 * phone, two by two and without the line on how to read them (MobileStats mockup).
 */
export function KeyFigures({ posts, accounts, impressions, interactions }: KeyFiguresProps) {
  const figures = [
    { label: STATS_TEXTS.posts, value: formatCount(posts), hint: formatAccountsHint(accounts) },
    {
      label: STATS_TEXTS.impressions,
      value: formatCount(impressions),
      hint: STATS_TEXTS.impressionsHint,
    },
    {
      label: STATS_TEXTS.interactions,
      value: formatCount(interactions),
      hint: STATS_TEXTS.interactionsHint,
    },
    {
      label: STATS_TEXTS.rate,
      value: formatRate({ interactions, impressions }),
      hint: STATS_TEXTS.rateHint,
    },
  ];

  return (
    <dl className={styles.grid}>
      {figures.map(({ label, value, hint }) => (
        <div key={label} className={styles.figure}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.value}>{value}</dd>
          <dd className={styles.hint}>{hint}</dd>
        </div>
      ))}
    </dl>
  );
}
