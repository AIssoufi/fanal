import { joinClassNames } from '../../../../utils/classNames';
import { DocLink } from '../../../components/DocLink/DocLink';
import type { ComponentGroup } from '../../../utils/componentGroups';
import * as cardStyles from '../cardStyles.css';
import * as styles from './ComponentGroupCards.css';
import { COMPONENT_NAME_SEPARATOR } from './constants';

/** Props of {@link ComponentGroupCards}. */
export interface ComponentGroupCardsProps {
  /** Groups of components, in the order of the sidebar; nothing renders without them. */
  groups?: readonly ComponentGroup[];
}

/**
 * The cards of « Composants » on the Accueil page (SbWelcome mockup): one by group of the
 * sidebar, with its number of components and their names. A click opens the first component of
 * the group.
 */
export function ComponentGroupCards({ groups = [] }: ComponentGroupCardsProps) {
  if (groups.length === 0) {
    return null;
  }
  return (
    <ul className={joinClassNames([cardStyles.cardGrid, styles.grid])}>
      {groups.map((group) => (
        <li key={group.name}>
          <DocLink
            title={group.firstTitle}
            className={joinClassNames([cardStyles.linkCard, styles.card])}
          >
            <span className={cardStyles.cardTitleRow}>
              <span className={cardStyles.cardTitle}>{group.name}</span>
              <span className={styles.count}>{group.components.length}</span>
            </span>
            <span className={cardStyles.cardText}>
              {group.components.join(COMPONENT_NAME_SEPARATOR)}
            </span>
          </DocLink>
        </li>
      ))}
    </ul>
  );
}
