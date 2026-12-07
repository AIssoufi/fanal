import type { ValueToken } from '../../../tokenSource';
import { formatVarsPath } from '../../../utils/tokens';
import { PATH_SEPARATOR, SAMPLE_KINDS, TOKEN_COLUMNS } from './constants';
import * as styles from './ValueTokenSection.css';

/** How a table shows its tokens. */
export type SampleKind = (typeof SAMPLE_KINDS)[number];

/** Props of {@link ValueTokenSection}. */
export interface ValueTokenSectionProps {
  /** Title of the section. */
  title?: string;
  /** Tokens of the section, from the smallest. */
  tokens?: readonly ValueToken[];
  /** Group of `vars` of the tokens, such as `space` or `radius`. */
  group?: string;
  /** How to show each token: a bar as long as a margin (default), or a square with a corner. */
  sample?: SampleKind;
}

/**
 * Section of the Espacements et rayons page: a table of tokens with one value for both themes,
 * each with its name, its name in the code, its value, an example and its usage, as the scale of
 * the Typographie page. Without tokens, the section renders nothing.
 */
export function ValueTokenSection({
  title = '',
  tokens = [],
  group = '',
  sample = 'bar',
}: ValueTokenSectionProps) {
  if (tokens.length === 0) {
    return null;
  }
  const isCorner = sample === 'corner';

  return (
    <section className={styles.section}>
      {title !== '' && <h2 className={styles.title}>{title}</h2>}
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.columnHeader}>{TOKEN_COLUMNS.token}</th>
            <th className={styles.columnHeader}>{TOKEN_COLUMNS.sample}</th>
            <th className={styles.columnHeader}>{TOKEN_COLUMNS.usage}</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((token) => (
            <tr key={token.name} className={styles.row}>
              <td className={styles.tokenCell}>
                <span className={styles.tokenName}>{token.name}</span>
                <span className={styles.tokenPath}>
                  {formatVarsPath({ name: token.name, group }) + PATH_SEPARATOR + token.value}
                </span>
              </td>
              <td className={styles.sampleCell}>
                <span
                  className={isCorner ? styles.corner : styles.bar}
                  style={isCorner ? { borderRadius: token.value } : { width: token.value }}
                  aria-hidden="true"
                />
              </td>
              <td className={styles.usageCell}>{token.usage}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
