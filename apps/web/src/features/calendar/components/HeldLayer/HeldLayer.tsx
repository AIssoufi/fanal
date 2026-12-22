import type { CSSProperties, ReactNode, Ref } from 'react';

import * as styles from './HeldLayer.css';

/** Props of {@link HeldLayer}. */
export interface HeldLayerProps {
  /** The card of the post; an empty layer without it. */
  children?: ReactNode;
  /** Where the card starts and its size, in the window; its top left corner by default. */
  place?: Pick<CSSProperties, 'left' | 'top' | 'width' | 'height'>;
  /**
   * Whether the place under the pointer refuses the post.
   *
   * @default false
   */
  isRefused?: boolean;
  /** Ref of the layer that covers the page. */
  layerRef?: Ref<HTMLDivElement>;
  /** Ref of the card, which the drag moves with the pointer. */
  cardRef?: Ref<HTMLDivElement>;
}

/**
 * Layer over the page while a post is held, with the card of the post, whatever its look. It is
 * hidden from screen readers, which hear the steps of the drag in the live region.
 */
export function HeldLayer({
  children,
  place,
  isRefused = false,
  layerRef,
  cardRef,
}: HeldLayerProps) {
  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={isRefused ? `${styles.layer} ${styles.refusedLayer}` : styles.layer}
    >
      <div ref={cardRef} className={styles.card} style={{ left: 0, top: 0, ...place }}>
        {children}
      </div>
    </div>
  );
}
