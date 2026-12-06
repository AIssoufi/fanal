import { vars } from '@fanal/tokens';
import { globalStyle } from '@vanilla-extract/css';

import { FOCUS_RING_OFFSET, FOCUS_RING_WIDTH } from './constants';

// Reset and base styles of every Fanal page. The theme class (lightTheme or darkTheme) sits on
// <html>, so the body and everything below read the token values of that theme.

globalStyle('*, *::before, *::after', {
  boxSizing: 'border-box',
});

globalStyle('body', {
  margin: 0,
  background: vars.color.ground,
  color: vars.color.ink,
  fontFamily: vars.text.body.fontFamily,
  fontSize: vars.text.body.fontSize,
  lineHeight: vars.text.body.lineHeight,
  fontWeight: vars.text.body.fontWeight,
  WebkitFontSmoothing: 'antialiased',
});

globalStyle('h1, h2, h3, h4, h5, h6, p, figure, blockquote, dl, dd, ul, ol', {
  margin: 0,
});

globalStyle('button, input, textarea, select', {
  font: 'inherit',
  color: 'inherit',
});

// While a modal dialog is open, the page behind its veil stays still: the native dialog makes it
// inert, but the wheel or a swipe over the veil would still scroll it. The room of the scrollbar
// stays, so the page does not move sideways as its scrollbar goes.
globalStyle('html:has(dialog:modal)', {
  overflow: 'hidden',
  scrollbarGutter: 'stable',
});

globalStyle(':focus-visible', {
  outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
  outlineOffset: FOCUS_RING_OFFSET,
});
