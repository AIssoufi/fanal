import { LogoMark } from '../../../components/LogoMark/LogoMark';
import { joinClassNames } from '../../../utils/classNames';
import { DocMarkdown } from '../../components/DocMarkdown/DocMarkdown';
import { DocPage } from '../../components/DocPage/DocPage';
import { FOUNDATIONS_EYEBROW } from '../../constants';
import { LOGOS_README } from '../../designSystemReadme';
import { extractMarkdownSection } from '../../utils/markdown';
import { LOGO_BACKGROUNDS, LOGO_TITLE, LOGOS_README_HEADING, WORDMARK } from './constants';
import * as styles from './LogoPage.css';

/** Props of {@link LogoPage}. */
export interface LogoPageProps {
  /** Text of the README of the logos; the file itself by default. */
  readme?: string;
}

/**
 * Fondations, Logo: the mark and its word on the page and on the navigation, drawn by
 * `LogoMark`, then the README of the logos as it is (files, spacing, smallest size). No mockup
 * draws it: it takes the frame of the foundation pages.
 */
export function LogoPage({ readme = LOGOS_README }: LogoPageProps) {
  return (
    <DocPage eyebrow={FOUNDATIONS_EYEBROW} title={LOGO_TITLE}>
      <div className={styles.backgrounds}>
        {LOGO_BACKGROUNDS.map(({ tone, caption }) => (
          <figure key={tone} className={styles.figure}>
            <span className={joinClassNames([styles.lockupLayout, styles.lockup[tone]])}>
              <LogoMark tone={tone} />
              <span className={styles.wordmark}>{WORDMARK}</span>
            </span>
            <figcaption className={styles.caption}>{caption}</figcaption>
          </figure>
        ))}
      </div>
      <DocMarkdown
        markdown={extractMarkdownSection({ markdown: readme, heading: LOGOS_README_HEADING })}
      />
    </DocPage>
  );
}
