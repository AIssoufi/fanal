import { Toast } from '@fanal/ui';
import { type FocusEvent, useState } from 'react';

import type { ToastEntry } from '../../types';
import { isSelfDismissing } from '../../utils';
import { useDismissTimer } from './hooks/useDismissTimer/useDismissTimer';

/** Props of {@link ToastItem}. */
export interface ToastItemProps {
  /** Toast to show. Nothing renders without it. */
  toast?: ToastEntry;
  /** Takes the toast of this id away: once its time is over, or once its action is pressed. */
  onDismiss?: (id: string) => void;
}

/**
 * One toast of the notifications area. A confirmation goes away after five seconds, a pause
 * while the user points at it or has the focus in it; an error stays until its action is pressed.
 * Pressing the action runs it, then takes the toast away.
 */
export function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);

  const id = toast?.id ?? '';
  const isPaused = isHovered || hasFocus;
  const isRunning = toast !== undefined && isSelfDismissing(toast) && !isPaused;
  useDismissTimer({ isRunning, onDismiss: () => onDismiss?.(id) });

  if (!toast) {
    return null;
  }

  /** Runs the action of the toast, then takes it away. */
  const handleAction = () => {
    toast.onAction?.();
    onDismiss?.(id);
  };

  /** Resumes the time once the focus leaves the toast, not when it moves inside it. */
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const isFocusInside = event.currentTarget.contains(event.relatedTarget);
    if (!isFocusInside) {
      setHasFocus(false);
    }
  };

  return (
    <div
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      onFocus={() => {
        setHasFocus(true);
      }}
      onBlur={handleBlur}
    >
      <Toast
        message={toast.message}
        title={toast.title}
        tone={toast.tone}
        actionLabel={toast.actionLabel}
        onAction={handleAction}
      />
    </div>
  );
}
