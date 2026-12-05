import type { IconName } from '../Icon/types';
import type { CalloutTone } from './types';

/**
 * Tones of a callout, from the error states of the DemoAccess mockup: `danger` on the danger tint
 * for a failure the user must notice ("La démo ne répond pas…"), `neutral` on the ground grey for
 * a state to wait out ("La démo n’est pas prête…").
 */
export const CALLOUT_TONES = ['danger', 'neutral'] as const;

/** Icon before the message, by tone: an alert for a failure, an information otherwise. */
export const CALLOUT_ICONS = {
  danger: 'alert',
  neutral: 'info',
} as const satisfies Record<CalloutTone, IconName>;

/**
 * Role of the callout, by tone: an alert, read at once, for a failure; a status, read when the
 * reader is free, for a state to wait out.
 */
export const CALLOUT_ROLES = {
  danger: 'alert',
  neutral: 'status',
} as const satisfies Record<CalloutTone, 'alert' | 'status'>;
