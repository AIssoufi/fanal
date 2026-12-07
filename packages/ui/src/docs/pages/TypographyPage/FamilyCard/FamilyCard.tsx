import { joinWithAnd } from '../../../utils/frenchText';
import { familyName } from '../../../utils/tokens';
import { FAMILY_SAMPLE, FAMILY_USAGES, VARS_FONT_PREFIX, WEIGHTS_LABEL } from './constants';
import * as styles from './FamilyCard.css';

/** Props of {@link FamilyCard}. */
export interface FamilyCardProps {
  /** Id of the family in `tokens.json`, such as `display`. */
  id?: string;
  /** Font stack of the family, such as `"Space Grotesk", system-ui, sans-serif`. */
  stack?: string;
  /** Weights that the styles of the family take, from the lightest. */
  weights?: readonly number[];
}

/**
 * Card of a font family on the Typographie page (SbTypography mockup): « Aa Bb 123 » in the
 * family, its name, what it is for, its weights and its name in the code. A family without a
 * known usage or without weights leaves that sentence out; without an id, the card renders
 * nothing.
 */
export function FamilyCard({ id = '', stack = '', weights = [] }: FamilyCardProps) {
  if (id === '') {
    return null;
  }
  const label = weights.length === 1 ? WEIGHTS_LABEL.one : WEIGHTS_LABEL.several;
  const sentences = [
    FAMILY_USAGES[id],
    weights.length > 0 ? `${label} ${joinWithAnd(weights.map(String))}.` : undefined,
  ].filter((sentence) => sentence !== undefined);

  return (
    <li className={styles.card}>
      <span className={styles.sample} style={{ fontFamily: stack }} aria-hidden="true">
        {FAMILY_SAMPLE}
      </span>
      <span className={styles.name}>{familyName(stack)}</span>
      {sentences.length > 0 && <p className={styles.usage}>{sentences.join(' ')}</p>}
      <span className={styles.code}>{VARS_FONT_PREFIX + id}</span>
    </li>
  );
}
