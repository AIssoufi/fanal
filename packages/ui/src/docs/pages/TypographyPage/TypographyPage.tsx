import { DocPage } from '../../components/DocPage/DocPage';
import { FOUNDATIONS_EYEBROW } from '../../constants';
import { TYPE_FAMILIES, TYPE_GROUPS, type TypeGroup } from '../../tokenSource';
import { capitalize, formatCountInWords, joinWithAnd } from '../../utils/frenchText';
import { formatTypeStyleMeta, listFontWeights } from '../../utils/tokens';
import {
  FAMILY_NOUNS,
  SCALE_COLUMNS,
  SCALE_TITLE,
  STYLE_NOUNS,
  TYPOGRAPHY_LEDE_END,
  TYPOGRAPHY_TITLE,
} from './constants';
import { FamilyCard } from './FamilyCard/FamilyCard';
import * as styles from './TypographyPage.css';

/** Props of {@link TypographyPage}. */
export interface TypographyPageProps {
  /** Font stacks by id of family; those of `tokens.json` by default. */
  families?: Readonly<Record<string, string>>;
  /** Groups of text styles; those of `tokens.json` by default. */
  groups?: readonly TypeGroup[];
}

/**
 * Fondations, Typographie (SbTypography mockup): the families, then every text style of
 * `tokens.json` with its values, an example written in it and its usage. The page reads the file,
 * so the counts of the lede, the weights and the scale follow it.
 */
export function TypographyPage({
  families = TYPE_FAMILIES,
  groups = TYPE_GROUPS,
}: TypographyPageProps) {
  const familyIds = Object.keys(families);
  const styleCount = groups.reduce((count, group) => count + group.styles.length, 0);
  const counts = joinWithAnd([
    formatCountInWords({ count: familyIds.length, ...FAMILY_NOUNS }),
    formatCountInWords({ count: styleCount, ...STYLE_NOUNS }),
  ]);
  const lede = `${capitalize(counts)}. ${TYPOGRAPHY_LEDE_END}`;

  return (
    <DocPage eyebrow={FOUNDATIONS_EYEBROW} title={TYPOGRAPHY_TITLE} lede={lede}>
      <ul className={styles.families}>
        {familyIds.map((id) => (
          <FamilyCard
            key={id}
            id={id}
            stack={families[id]}
            weights={listFontWeights(
              groups.filter((group) => group.family === id).flatMap((group) => group.styles),
            )}
          />
        ))}
      </ul>
      <section className={styles.scale}>
        <h2 className={styles.scaleTitle}>{SCALE_TITLE}</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.columnHeader}>{SCALE_COLUMNS.style}</th>
              <th className={styles.columnHeader}>{SCALE_COLUMNS.sample}</th>
              <th className={styles.columnHeader}>{SCALE_COLUMNS.usage}</th>
            </tr>
          </thead>
          <tbody>
            {groups.flatMap((group) =>
              group.styles.map((typeStyle) => (
                <tr key={typeStyle.name} className={styles.row}>
                  <td className={styles.styleCell}>
                    <span className={styles.styleName}>{typeStyle.name}</span>
                    <span className={styles.styleMeta}>{formatTypeStyleMeta(typeStyle)}</span>
                  </td>
                  <td className={styles.sampleCell}>
                    <span
                      style={{
                        fontFamily: families[group.family],
                        fontSize: typeStyle.fontSize,
                        lineHeight: typeStyle.lineHeight,
                        fontWeight: typeStyle.fontWeight,
                        letterSpacing: typeStyle.letterSpacing,
                      }}
                    >
                      {typeStyle.sample}
                    </span>
                  </td>
                  <td className={styles.usageCell}>{typeStyle.usage}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </section>
    </DocPage>
  );
}
