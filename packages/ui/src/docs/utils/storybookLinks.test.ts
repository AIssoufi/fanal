import { describe, expect, it } from 'vitest';

import { isPlainClick, toStorybookHref, type ClickKeys } from './storybookLinks';

/** A plain click of the main button. */
const PLAIN_CLICK: ClickKeys = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
};

describe('toStorybookHref', () => {
  it.each([
    ['Accueil', './?path=/story/accueil'],
    ['Fondations/Couleurs', './?path=/story/fondations-couleurs'],
    ['Fondations/Espacements et rayons', './?path=/story/fondations-espacements-et-rayons'],
    ['Composants/Actions/Button', './?path=/story/composants-actions-button'],
  ])('links %s', (title, href) => {
    expect(toStorybookHref(title)).toBe(href);
  });

  it('links the first entry for an empty title', () => {
    expect(toStorybookHref('')).toBe('./?path=/story/');
  });
});

describe('isPlainClick', () => {
  it('takes a plain click of the main button', () => {
    expect(isPlainClick(PLAIN_CLICK)).toBe(true);
  });

  it.each([
    ['the middle button', { button: 1 }],
    ['the right button', { button: 2 }],
    ['Cmd', { metaKey: true }],
    ['Ctrl', { ctrlKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['a handled click', { defaultPrevented: true }],
  ])('leaves a click with %s to the browser', (_case, keys) => {
    expect(isPlainClick({ ...PLAIN_CLICK, ...keys })).toBe(false);
  });
});
