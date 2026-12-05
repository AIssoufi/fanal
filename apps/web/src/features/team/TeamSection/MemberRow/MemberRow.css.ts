import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../styles/media';
import {
  MEMBER_IDENTITY_BASIS,
  REVIEW_CELL_MIN_WIDTH,
  ROLE_CELL_MIN_WIDTH,
  SOLE_ADMIN_MAX_WIDTH,
} from './constants';

/**
 * Row of a member, under a line in `surfaceSunken`, with the reason of a refusal under it. The
 * 14 px above and under it take `space[4]`, the 10 px between its parts `space[3]`.
 */
export const row = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  paddingBlock: vars.space[4],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** Initials, name, role and review in a line, whose parts wrap on a narrow screen. */
export const main = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${vars.space[3]} ${vars.space[4]}`,
});

/** Name above the address, which takes the room left. */
export const identity = style({
  flex: `1 1 ${MEMBER_IDENTITY_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
});

/** Name of the member. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** « (vous) » after the name of the signed-in user, in the regular weight of the muted ink. */
export const self = style({
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** Address of the member, which may break anywhere. */
export const email = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
  overflowWrap: 'anywhere',
});

/**
 * Role of the member, 200 px wide at least so that the reviews line up, which the menu fills; the
 * width of a phone.
 */
export const role = style({
  minWidth: ROLE_CELL_MIN_WIDTH,
  '@media': {
    [PHONE_MEDIA]: { flexBasis: '100%', minWidth: 0 },
  },
});

/** The pill of the only admin above its hint, 4 px apart, 260 px wide at most. */
export const soleAdmin = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[1],
  maxWidth: SOLE_ADMIN_MAX_WIDTH,
});

/** « Seul administrateur de l’espace… », 12 px in the muted ink. */
export const hint = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** Review of the member, 220 px wide at least so that the pills line up; the width of a phone. */
export const review = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  minWidth: REVIEW_CELL_MIN_WIDTH,
  color: vars.color.inkMuted,
  '@media': {
    [PHONE_MEDIA]: { flexBasis: '100%', minWidth: 0 },
  },
});
