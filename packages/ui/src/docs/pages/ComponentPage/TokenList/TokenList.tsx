import { toTokenSwatch } from '../utils/docsParameters';
import * as styles from './TokenList.css';

/** Props of {@link TokenList}. */
export interface TokenListProps {
  /** Names of the tokens of `tokens.json`, such as `accent`; nothing renders without them. */
  tokens?: readonly string[];
}

/**
 * The « Jetons utilisés » pills of the page of a component (SbButtonDocs mockup): the name of each
 * token, after a dot of its light color for a color.
 */
export function TokenList({ tokens = [] }: TokenListProps) {
  if (tokens.length === 0) {
    return null;
  }
  return (
    <ul className={styles.list}>
      {tokens.map(toTokenSwatch).map(({ name, color }) => (
        <li key={name} className={styles.pill}>
          {color !== '' && (
            <span aria-hidden="true" className={styles.dot} style={{ background: color }} />
          )}
          {name}
        </li>
      ))}
    </ul>
  );
}
