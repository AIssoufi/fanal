import { Markdown } from '@storybook/addon-docs/blocks';
import { type ComponentProps, Fragment } from 'react';

import * as styles from './DocMarkdown.css';

/** Options of the Markdown block of Storybook. */
type MarkdownOptions = NonNullable<ComponentProps<typeof Markdown>['options']>;

/**
 * Elements of the Markdown: plain ones in the styles of the kit, instead of those of Storybook,
 * with no wrapper, so the spacing of the prose reaches the paragraphs. The headings go up one
 * level, since the section they come from sits under the title of the page.
 */
const MARKDOWN_OPTIONS: MarkdownOptions = {
  wrapper: Fragment,
  overrides: {
    h1: { component: 'h2' },
    h2: { component: 'h2' },
    h3: { component: 'h2' },
    h4: { component: 'h3' },
    h5: { component: 'h4' },
    h6: { component: 'h5' },
    a: { component: 'a' },
    code: { component: 'code' },
  },
};

/** Props of {@link DocMarkdown}. */
export interface DocMarkdownProps {
  /** Markdown to show, such as a section of `docs/design-system/README.md`. */
  markdown?: string;
}

/**
 * Shows Markdown on a documentation page, in the text styles of the kit: a section of a README
 * imported as it is, so the page never holds a copy to maintain. Renders nothing without text.
 */
export function DocMarkdown({ markdown = '' }: DocMarkdownProps) {
  if (markdown.trim() === '') {
    return null;
  }
  return (
    <div className={styles.prose}>
      <Markdown options={MARKDOWN_OPTIONS}>{markdown}</Markdown>
    </div>
  );
}
