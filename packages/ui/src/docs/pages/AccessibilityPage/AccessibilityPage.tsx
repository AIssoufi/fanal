import { DocMarkdown } from '../../components/DocMarkdown/DocMarkdown';
import { DocPage } from '../../components/DocPage/DocPage';
import { DESIGN_SYSTEM_README_HEADINGS, GUIDES_EYEBROW } from '../../constants';
import { DESIGN_SYSTEM_README } from '../../designSystemReadme';
import { extractMarkdownSection } from '../../utils/markdown';
import { ACCESSIBILITY_LEDE, CHECK_STEPS, CHECK_TITLE } from './constants';
import * as styles from './AccessibilityPage.css';

/** Props of {@link AccessibilityPage}. */
export interface AccessibilityPageProps {
  /** Text of the README of the design system; the file itself by default. */
  readme?: string;
}

/**
 * Guides, Accessibilité: what the kit guarantees, from the « Accessibilité » section of
 * `docs/design-system/README.md` shown as it is, then how to check it. No mockup draws it: its
 * lede is the principle of the Accueil page, and its steps were validated as coded in part 11 of
 * `docs/maquettes/decisions-6-decembre.md`.
 */
export function AccessibilityPage({ readme = DESIGN_SYSTEM_README }: AccessibilityPageProps) {
  const heading = DESIGN_SYSTEM_README_HEADINGS.accessibility;
  return (
    <DocPage eyebrow={GUIDES_EYEBROW} title={heading} lede={ACCESSIBILITY_LEDE}>
      <DocMarkdown markdown={extractMarkdownSection({ markdown: readme, heading })} />
      <section className={styles.section}>
        <h2 className={styles.title}>{CHECK_TITLE}</h2>
        <DocMarkdown markdown={CHECK_STEPS} />
      </section>
    </DocPage>
  );
}
