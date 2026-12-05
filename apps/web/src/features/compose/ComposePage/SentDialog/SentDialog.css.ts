import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../styles/media';
import { TEXT_LINES } from './constants';

/**
 * The dialog, over the whole screen of a phone, as the final screen of the MobileCompose mockup.
 * The doubled class beats the size of the dialog.
 */
export const dialog = style({
  '@media': {
    [PHONE_MEDIA]: {
      selectors: {
        '&&': {
          width: '100%',
          height: '100%',
          maxWidth: '100%',
          maxHeight: '100%',
          margin: 0,
          borderRadius: 0,
        },
      },
    },
  },
});

/**
 * Round mark of the clock or the check above the title, from the Scheduled and Published mockups. Its 64 px
 * take the closest size token, 44 px, as the mark of the SessionExpired dialog does.
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.accentTint,
  color: vars.color.accent,
});

/** Pencil of a post back in the drafts, on the sunken surface, in the soft ink (Scheduled mockup). */
export const draftMark = style({
  background: vars.color.surfaceSunken,
  color: vars.color.inkSoft,
});

/** Card of the scheduled post: its date and status, its networks, the start of its text. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
});

/** Card of a post back in the drafts, dashed like a draft. */
export const draftCard = style({
  borderStyle: 'dashed',
  borderColor: vars.color.draftBorder,
});

/** Date of the post on the left, its status on the right. */
export const cardHead = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

/** "Jeudi 10 décembre à 09 h 30". */
export const when = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** Networks of the post, one pill each. */
export const networks = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Pill of a network: its badge and its name, on the ground color. */
export const network = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  paddingBlock: vars.space[1],
  paddingInline: `${vars.space[1]} ${vars.space[3]}`,
  borderRadius: vars.radius.full,
  background: vars.color.ground,
  color: vars.color.ink,
});

/**
 * Start of the text of the post, cut after two lines. The mockup cuts it with
 * `-webkit-line-clamp`, which needs the deprecated `-webkit-box-orient`: the height of two lines
 * cuts it here, without an ellipsis, as on the card of a draft.
 */
export const text = style({
  ...vars.text.body,
  margin: 0,
  maxHeight: `calc(${TEXT_LINES} * ${vars.text.body.lineHeight})`,
  overflow: 'hidden',
  color: vars.color.inkSoft,
});

/** "Une notification vous prévient si un réseau refuse la publication." */
export const notice = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Accounts of the published post, one row each, in one outlined list (Published mockup). */
export const accounts = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
});

/** Row of an account: its badge, its network and name, then "En ligne"; a line between rows. */
export const account = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: vars.space[3],
  color: vars.color.ink,
  selectors: {
    '& + &': {
      borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
    },
  },
});

/** Network and name of an account, which take the room left. */
export const accountName = style({
  flex: 1,
  minWidth: 0,
  fontWeight: FONT_WEIGHT.semibold,
});

/** "En ligne", in the accent color. */
export const online = style({
  ...vars.text.label,
  color: vars.color.accentStrong,
});

/** Links of the actions, drawn as buttons, without the underline of a link; across a phone screen. */
export const action = style({
  textDecoration: 'none',
  '@media': {
    [PHONE_MEDIA]: { width: '100%' },
  },
});

/**
 * "Annuler la programmation" or "Reprogrammer", alone on the left of the actions, with the 12 px
 * of padding of the mockup; on a phone, across the screen above the links.
 */
export const switchButton = style({
  marginInlineEnd: 'auto',
  paddingInline: vars.space[3],
  '@media': {
    [PHONE_MEDIA]: { width: '100%', marginInlineEnd: 0 },
  },
});

/** Failure of a switch, on the tint of the danger color. */
export const failure = style({
  ...vars.text.label,
  margin: 0,
  padding: vars.space[3],
  borderRadius: vars.radius.sm,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});
