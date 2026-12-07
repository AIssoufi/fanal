import { DEFAULT_VARIANT_COLUMNS } from '../constants';
import type { VariantColumnCount, VariantItem } from '../types';
import * as styles from './VariantGrid.css';

/** Props of {@link VariantGrid}. */
export interface VariantGridProps {
  /** The stories, in their order; nothing renders without them. */
  variants?: readonly VariantItem[];
  /**
   * Columns of the grid: 4 as in SbButtonDocs, fewer for wide components. An unknown number
   * takes 4.
   *
   * @default 4
   */
  columns?: VariantColumnCount;
}

/**
 * The « Variantes » grid of the page of a component (SbButtonDocs mockup): each story on the page
 * ground, its name under it. A story taller than its tile makes its row grow.
 */
export function VariantGrid({
  variants = [],
  columns = DEFAULT_VARIANT_COLUMNS,
}: VariantGridProps) {
  if (variants.length === 0) {
    return null;
  }
  const gridClass = Object.hasOwn(styles.grid, columns)
    ? styles.grid[columns]
    : styles.grid[DEFAULT_VARIANT_COLUMNS];
  return (
    <ul className={gridClass}>
      {variants.map((variant) => (
        <li key={variant.id} className={styles.item}>
          <div className={styles.tile}>{variant.story}</div>
          <span className={styles.name}>{variant.name}</span>
        </li>
      ))}
    </ul>
  );
}
