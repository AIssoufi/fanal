import { DocMarkdown } from '../../components/DocMarkdown/DocMarkdown';
import { DocPage } from '../../components/DocPage/DocPage';
import { DESIGN_SYSTEM_README_HEADINGS, GUIDES_EYEBROW } from '../../constants';
import { DESIGN_SYSTEM_README } from '../../designSystemReadme';
import { extractMarkdownSection } from '../../utils/markdown';

/** Props of {@link DesignRulesPage}. */
export interface DesignRulesPageProps {
  /** Text of the README of the design system; the file itself by default. */
  readme?: string;
}

/**
 * Guides, Règles de conception: the section of the same name of `docs/design-system/README.md`,
 * shown as it is, so the page never holds a copy to maintain (`docs/maquettes/storybook.md`).
 */
export function DesignRulesPage({ readme = DESIGN_SYSTEM_README }: DesignRulesPageProps) {
  const heading = DESIGN_SYSTEM_README_HEADINGS.designRules;
  return (
    <DocPage eyebrow={GUIDES_EYEBROW} title={heading}>
      <DocMarkdown markdown={extractMarkdownSection({ markdown: readme, heading })} />
    </DocPage>
  );
}
