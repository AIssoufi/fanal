import { DocPage } from '../../components/DocPage/DocPage';
import { FOUNDATIONS_EYEBROW } from '../../constants';
import { COLOR_TOKENS, TOKEN_THEMES, type ThemedToken, type TokenTheme } from '../../tokenSource';
import { groupColorTokens } from '../../utils/colorGroups';
import { ColorCard } from './ColorCard/ColorCard';
import { COLOR_GROUPS, COLORS_LEDE_END, COLORS_TITLE, LEGEND_TOKEN } from './constants';
import * as styles from './ColorsPage.css';

/** Props of {@link ColorsPage}. */
export interface ColorsPageProps {
  /** Color tokens; those of `tokens.json` by default. */
  tokens?: readonly ThemedToken[];
  /** Themes; those of `tokens.json` by default. */
  themes?: readonly TokenTheme[];
}

/**
 * Fondations, Couleurs (SbColors mockup): every color token of `tokens.json`, by group, each with
 * its light and dark values and its usage. The page reads the file, so a new or changed token
 * shows without touching it; the number of tokens of the lede is counted.
 */
export function ColorsPage({ tokens = COLOR_TOKENS, themes = TOKEN_THEMES }: ColorsPageProps) {
  const groups = groupColorTokens({ tokens, groups: COLOR_GROUPS });
  const legendToken = tokens.find((token) => token.name === LEGEND_TOKEN);

  return (
    <DocPage
      eyebrow={FOUNDATIONS_EYEBROW}
      title={COLORS_TITLE}
      lede={`${String(tokens.length)} ${COLORS_LEDE_END}`}
      details={
        <div className={styles.legend}>
          {themes.map((theme) => (
            <span key={theme.id} className={styles.legendItem}>
              <span
                className={styles.legendSwatch}
                style={{ background: legendToken?.value[theme.id] }}
                aria-hidden="true"
              />
              {theme.name}
            </span>
          ))}
        </div>
      }
    >
      {groups.map((group) => (
        <section key={group.title} className={styles.group}>
          <h2 className={styles.groupTitle}>{group.title}</h2>
          <ul className={styles.grid}>
            {group.tokens.map((token) => (
              <ColorCard key={token.name} token={token} themes={themes} />
            ))}
          </ul>
        </section>
      ))}
    </DocPage>
  );
}
