import type { ReactNode } from 'react';

import { ICON_STROKE_WIDTH } from '../../../../components/Icon/constants';
import { Icon } from '../../../../components/Icon/Icon';
import { joinClassNames } from '../../../../utils/classNames';
import { DocIcon } from '../../../components/DocIcon/DocIcon';
import { DocLink } from '../../../components/DocLink/DocLink';
import { DOC_PAGE_TITLES, ICON_SIZES_PX } from '../../../constants';
import {
  COLOR_TOKENS,
  RADIUS_TOKENS,
  SPACING_TOKENS,
  type ThemedToken,
  type ValueToken,
} from '../../../tokenSource';
import { formatColorSummary, formatIconSummary } from '../../../utils/summaries';
import { formatSpacingSummary } from '../../../utils/tokens';
import * as cardStyles from '../cardStyles.css';
import {
  FOUNDATION_COLOR_SAMPLES,
  FOUNDATION_ICON_SAMPLES,
  FOUNDATION_SPACING_SAMPLES,
  FOUNDATIONS,
} from '../constants';
import * as styles from './FoundationCards.css';

/** Between the groups of a title of the sidebar. */
const TITLE_SEPARATOR = '/';

/** Props of {@link FoundationCards}. */
export interface FoundationCardsProps {
  /** Color tokens; those of `tokens.json` by default. */
  colors?: readonly ThemedToken[];
  /** Margins; those of `tokens.json` by default. */
  spacing?: readonly ValueToken[];
  /** Radii; those of `tokens.json` by default. */
  radii?: readonly ValueToken[];
}

/** A card of a foundation page. */
interface FoundationCard {
  /** Title of the page in the sidebar. */
  title: string;
  /** Drawing of the page. */
  preview: ReactNode;
  /** What the page holds. */
  text: string;
}

/**
 * The four cards of « Fondations » on the Accueil page (SbWelcome mockup), each a drawing, the
 * name of its page, an arrow and what the page holds, counted from `tokens.json`. A click opens
 * the page.
 */
export function FoundationCards({
  colors = COLOR_TOKENS,
  spacing = SPACING_TOKENS,
  radii = RADIUS_TOKENS,
}: FoundationCardsProps) {
  const cards: FoundationCard[] = [
    {
      title: DOC_PAGE_TITLES.colors,
      preview: FOUNDATION_COLOR_SAMPLES.map((name) => (
        <span
          key={name}
          className={styles.swatch}
          style={{ background: colors.find((token) => token.name === name)?.value.light }}
        />
      )),
      text: formatColorSummary(colors.length),
    },
    {
      title: DOC_PAGE_TITLES.typography,
      preview: (
        <>
          <span className={joinClassNames([styles.typeSample, styles.displaySample])}>
            {FOUNDATIONS.typeSample}
          </span>
          <span className={styles.typeSample}>{FOUNDATIONS.typeSample}</span>
        </>
      ),
      text: FOUNDATIONS.typography,
    },
    {
      title: DOC_PAGE_TITLES.spacingAndRadii,
      preview: FOUNDATION_SPACING_SAMPLES.map((name) => {
        const size = spacing.find((token) => token.name === name)?.value;
        return (
          <span key={name} className={styles.spacingSquare} style={{ width: size, height: size }} />
        );
      }),
      text: formatSpacingSummary({ spacing, radii }),
    },
    {
      title: DOC_PAGE_TITLES.icons,
      preview: FOUNDATION_ICON_SAMPLES.map((name) => <Icon key={name} name={name} />),
      text: formatIconSummary({ strokeWidth: ICON_STROKE_WIDTH, sizes: ICON_SIZES_PX }),
    },
  ];

  return (
    <ul className={joinClassNames([cardStyles.cardGrid, styles.grid])}>
      {cards.map((card) => (
        <li key={card.title}>
          <DocLink
            title={card.title}
            className={joinClassNames([cardStyles.linkCard, styles.card])}
          >
            <span className={styles.preview} aria-hidden="true">
              {card.preview}
            </span>
            <span className={cardStyles.cardTitleRow}>
              <span className={cardStyles.cardTitle}>
                {card.title.split(TITLE_SEPARATOR).at(-1)}
              </span>
              <DocIcon name="arrowRight" className={cardStyles.cardArrow} />
            </span>
            <span className={cardStyles.cardText}>{card.text}</span>
          </DocLink>
        </li>
      ))}
    </ul>
  );
}
