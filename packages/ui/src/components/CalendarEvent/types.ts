/**
 * Step of the move of an event to another date: held under the pointer, place left behind, being
 * saved, just saved.
 */
export type EventMoveState = 'lifted' | 'left' | 'saving' | 'moved';
