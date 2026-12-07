import { useState } from 'react';

import { ICON_STROKE_WIDTH } from '../../../components/Icon/constants';
import { Icon } from '../../../components/Icon/Icon';
import type { IconName } from '../../../components/Icon/types';
import { ICON_NAMES } from '../../../components/Icon/utils';
import { TextField } from '../../../components/TextField/TextField';
import { DocMarkdown } from '../../components/DocMarkdown/DocMarkdown';
import { DocPage } from '../../components/DocPage/DocPage';
import { DESIGN_SYSTEM_README_HEADINGS, FOUNDATIONS_EYEBROW, ICON_SIZES_PX } from '../../constants';
import { DESIGN_SYSTEM_README } from '../../designSystemReadme';
import { extractMarkdownSection } from '../../utils/markdown';
import { formatIconSummary } from '../../utils/summaries';
import { ICONS_TITLE, NO_MATCH, SEARCH_LABEL } from './constants';
import * as styles from './IconsPage.css';
import { filterIconNames } from './utils';

/** Props of {@link IconsPage}. */
export interface IconsPageProps {
  /** Names of the icons; every icon of the kit by default. */
  names?: readonly IconName[];
  /** Text of the README of the design system; the file itself by default. */
  readme?: string;
}

/**
 * Fondations, Icônes: the stroke and the sizes, the « Iconographie » section of the README of
 * the design system as it is, then every icon of the kit with its name, which a field filters by
 * name. No mockup draws it: it takes the frame of the foundation pages.
 */
export function IconsPage({ names = ICON_NAMES, readme = DESIGN_SYSTEM_README }: IconsPageProps) {
  const [query, setQuery] = useState('');
  const matches = filterIconNames({ names, query });

  return (
    <DocPage
      eyebrow={FOUNDATIONS_EYEBROW}
      title={ICONS_TITLE}
      lede={formatIconSummary({ strokeWidth: ICON_STROKE_WIDTH, sizes: ICON_SIZES_PX })}
    >
      <DocMarkdown
        markdown={extractMarkdownSection({
          markdown: readme,
          heading: DESIGN_SYSTEM_README_HEADINGS.iconography,
        })}
      />
      <section className={styles.catalog}>
        <TextField
          className={styles.search}
          label={SEARCH_LABEL}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        {matches.length > 0 ? (
          <ul className={styles.grid}>
            {matches.map((name) => (
              <li key={name} className={styles.cell}>
                <Icon name={name} />
                <span className={styles.name}>{name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.noMatch} role="status">
            {NO_MATCH}
          </p>
        )}
      </section>
    </DocPage>
  );
}
