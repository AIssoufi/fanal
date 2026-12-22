/**
 * Size of the grip, in pixels: narrow enough for the right padding of an event, where it covers no
 * text (designer's decision, #226).
 */
export const GRIP_SIZE = { width: 8, height: 14 } as const;

/** Box in which the dots are drawn, from the `event-states` board of the design package. */
export const GRIP_VIEW_BOX = '0 0 10 14';

/** Radius of its dots, in units of the box. */
export const GRIP_DOT_RADIUS = 1.3;

/** Centers of its six dots, two columns of three. */
export const GRIP_DOTS = [
  { x: 3, y: 3 },
  { x: 3, y: 7 },
  { x: 3, y: 11 },
  { x: 7, y: 3 },
  { x: 7, y: 7 },
  { x: 7, y: 11 },
] as const;
