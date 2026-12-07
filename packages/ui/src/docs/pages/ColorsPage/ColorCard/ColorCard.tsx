import type { ThemedToken, TokenTheme } from '../../../tokenSource';
import { toCamelCase } from '../../../utils/tokens';
import { VALUE_SEPARATOR, VARS_COLOR_PREFIX } from './constants';
import * as styles from './ColorCard.css';

/** Props of {@link ColorCard}. */
export interface ColorCardProps {
  /** Color token of `tokens.json`; without it, the card renders nothing. */
  token?: ThemedToken;
  /** Themes, in the order of the halves of color: light on the left, dark on the right. */
  themes?: readonly TokenTheme[];
}

/**
 * Card of a color token on the Couleurs page (SbColors mockup): its value in each theme side by
 * side, its name, its name in the code, its values and its usage on two lines at most. A theme
 * without a value leaves its half empty and its value out.
 */
export function ColorCard({ token, themes = [] }: ColorCardProps) {
  if (token === undefined) {
    return null;
  }
  const values = themes.map((theme) => token.value[theme.id] ?? '');

  return (
    <li className={styles.card}>
      <span className={styles.swatches} aria-hidden="true">
        {themes.map((theme, index) => (
          <span key={theme.id} className={styles.swatch} style={{ background: values[index] }} />
        ))}
      </span>
      <span className={styles.body}>
        <span className={styles.name}>{token.name}</span>
        <span className={styles.code}>{VARS_COLOR_PREFIX + toCamelCase(token.name)}</span>
        <span className={styles.values}>
          {values.filter((value) => value !== '').join(VALUE_SEPARATOR)}
        </span>
        <span className={styles.usage}>{token.usage}</span>
      </span>
    </li>
  );
}
