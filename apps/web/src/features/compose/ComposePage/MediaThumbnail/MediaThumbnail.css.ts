import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Picture of a media, which fills the box its parent gives it and crops to it, over the sunken
 * surface that shows while it loads or when it cannot load.
 */
export const thumbnail = style({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  background: vars.color.surfaceSunken,
});
