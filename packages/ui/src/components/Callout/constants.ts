import type { IconName } from '../Icon/types';
import type { CalloutTone } from './types';

/**
 * Tones of a callout, from the DemoAccess and MobileDemo mockups: `danger` on the danger tint for
 * a failure the user must notice ("La démo ne répond pas…"), `neutral` on the ground grey for a
 * state to wait out ("La démo n’est pas prête…"), `info` on the accent tint for a lasting fact
 * ("Démo partagée" of the phone menu).
 */
export const CALLOUT_TONES = ['danger', 'neutral', 'info'] as const;

/** Icon before the message, by tone: an alert for a failure, an information otherwise. */
export const CALLOUT_ICONS = {
  danger: 'alert',
  neutral: 'info',
  info: 'info',
} as const satisfies Record<CalloutTone, IconName>;

/**
 * Role of the callout, by tone: an alert, read at once, for a failure; a status, read when the
 * reader is free, for a state to wait out or a lasting fact.
 */
export const CALLOUT_ROLES = {
  danger: 'alert',
  neutral: 'status',
  info: 'status',
} as const satisfies Record<CalloutTone, 'alert' | 'status'>;
