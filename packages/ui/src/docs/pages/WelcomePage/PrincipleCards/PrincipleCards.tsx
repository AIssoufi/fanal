import { DocIcon } from '../../../components/DocIcon/DocIcon';
import type { Principle } from '../constants';
import * as styles from './PrincipleCards.css';

/** Props of {@link PrincipleCards}. */
export interface PrincipleCardsProps {
  /** Principles, in their order; nothing renders without them. */
  principles?: readonly Principle[];
}

/**
 * The principles of the kit on the Accueil page (SbWelcome mockup): a drawing in a white square,
 * a title and what the principle means.
 */
export function PrincipleCards({ principles = [] }: PrincipleCardsProps) {
  if (principles.length === 0) {
    return null;
  }
  return (
    <ul className={styles.principles}>
      {principles.map((principle) => (
        <li key={principle.title} className={styles.principle}>
          <span className={styles.iconFrame}>
            <DocIcon name={principle.icon} className={styles.icon} />
          </span>
          <h3 className={styles.title}>{principle.title}</h3>
          <p className={styles.text}>{principle.text}</p>
        </li>
      ))}
    </ul>
  );
}
