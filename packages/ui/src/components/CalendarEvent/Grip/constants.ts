/** Size of the grip, in pixels, from the `event-states` board of the design package. */
export const GRIP_SIZE = { width: 10, height: 14 } as const;

/** Radius of its dots, in pixels. */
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
