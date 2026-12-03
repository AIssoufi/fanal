import type { ToastEntry } from '../types';
import { ToastItem } from './ToastItem/ToastItem';
import * as styles from './ToastRegion.css';

/** Props of {@link ToastRegion}. */
export interface ToastRegionProps {
  /** Toasts on screen, oldest first. */
  toasts?: ToastEntry[];
  /** Takes the toast of this id away. */
  onDismiss?: (id: string) => void;
}

/**
 * Notifications area of the app, a landmark named "Notifications" that stays in the page even
 * when empty, so that the toasts which appear in it are announced.
 */
export function ToastRegion({ toasts = [], onDismiss }: ToastRegionProps) {
  return (
    <section aria-label="Notifications" className={styles.region}>
      {toasts.map((toast) => (
        <div key={toast.id} className={styles.item}>
          <ToastItem toast={toast} onDismiss={onDismiss} />
        </div>
      ))}
    </section>
  );
}
