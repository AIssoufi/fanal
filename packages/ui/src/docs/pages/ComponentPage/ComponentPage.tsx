import type { ReactNode } from 'react';

import { DocPage } from '../../components/DocPage/DocPage';
import { DocSection } from '../../components/DocSection/DocSection';
import { CodeText } from './CodeText/CodeText';
import { ComponentHeader } from './ComponentHeader/ComponentHeader';
import { DEFAULT_VARIANT_COLUMNS, PROPS_LEDE, SECTION_TITLES } from './constants';
import { PropsTable } from './PropsTable/PropsTable';
import { StoryPreview } from './StoryPreview/StoryPreview';
import { TokenList } from './TokenList/TokenList';
import type {
  ComponentLink,
  ComponentUsage,
  PropRow,
  VariantColumnCount,
  VariantItem,
} from './types';
import { UsageAdvice } from './UsageAdvice/UsageAdvice';
import { VariantGrid } from './VariantGrid/VariantGrid';
import * as styles from './ComponentPage.css';

/** Props of {@link ComponentPage}. */
export interface ComponentPageProps {
  /** Groups above the component, such as « Composants / Actions ». */
  breadcrumb?: string;
  /** Name of the component, such as `Button`. */
  name?: string;
  /** What the component is for, in French. */
  description?: string;
  /** Links to its code, its mockup and its sheet. */
  links?: readonly ComponentLink[];
  /** The main story, rendered; the frame is left out without it. */
  story?: ReactNode;
  /** Element that renders the code of the main story in a `pre`, shown on demand. */
  code?: ReactNode;
  /** Every story, for the « Variantes » grid. */
  variants?: readonly VariantItem[];
  /**
   * Columns of the « Variantes » grid.
   *
   * @default 4
   */
  variantColumns?: VariantColumnCount;
  /** Advice of the « Usage » section. */
  usage?: ComponentUsage;
  /** Lines of the « Accessibilité » section. */
  a11y?: readonly string[];
  /** Rows of the « Propriétés » table. */
  propRows?: readonly PropRow[];
  /** Names of the tokens of the « Jetons utilisés » section. */
  tokens?: readonly string[];
}

/**
 * Documentation page of a component of the kit (SbButtonDocs mockup): its head, its main story
 * with its code, then the sections « Variantes », « Usage », « Accessibilité », « Propriétés » and
 * « Jetons utilisés ». A section without content is left out. The page stays in the light theme.
 */
export function ComponentPage({
  breadcrumb,
  name,
  description,
  links,
  story,
  code,
  variants = [],
  variantColumns = DEFAULT_VARIANT_COLUMNS,
  usage = {},
  a11y = [],
  propRows = [],
  tokens = [],
}: ComponentPageProps) {
  const hasStory = story !== undefined && story !== null;
  const hasUsage = (usage.do?.length ?? 0) + (usage.dont?.length ?? 0) > 0;

  return (
    <DocPage narrow>
      <ComponentHeader
        breadcrumb={breadcrumb}
        name={name}
        description={description}
        links={links}
      />
      {hasStory && <StoryPreview story={story} code={code} />}
      {variants.length > 0 && (
        <DocSection title={SECTION_TITLES.variants} spacing="tight">
          <VariantGrid variants={variants} columns={variantColumns} />
        </DocSection>
      )}
      {hasUsage && (
        <DocSection title={SECTION_TITLES.usage} spacing="tight">
          <UsageAdvice usage={usage} />
        </DocSection>
      )}
      {a11y.length > 0 && (
        <DocSection title={SECTION_TITLES.accessibility} spacing="tight">
          <ul className={styles.a11yList}>
            {a11y.map((line) => (
              <li key={line}>
                <CodeText text={line} />
              </li>
            ))}
          </ul>
        </DocSection>
      )}
      {propRows.length > 0 && (
        <DocSection title={SECTION_TITLES.props} lede={PROPS_LEDE} spacing="tight">
          <PropsTable rows={propRows} />
        </DocSection>
      )}
      {tokens.length > 0 && (
        <DocSection title={SECTION_TITLES.tokens} spacing="tight">
          <TokenList tokens={tokens} />
        </DocSection>
      )}
    </DocPage>
  );
}
