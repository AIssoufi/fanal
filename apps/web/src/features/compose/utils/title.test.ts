import { describe, expect, it } from 'vitest';

import { formatComposeEyebrow, getComposeTitle } from './title';

describe('getComposeTitle', () => {
  it.each<[boolean, boolean, string]>([
    [false, true, 'Nouvelle publication'],
    [false, false, 'Nouvelle publication'],
    [true, true, 'Modifier le brouillon'],
    [true, false, 'Publication'],
  ])('names a saved post %s that may change %s « %s »', (isSavedPost, isEditable, title) => {
    expect(getComposeTitle({ isSavedPost, isEditable })).toBe(title);
  });

  it('names a new post when nothing is given', () => {
    expect(getComposeTitle()).toBe('Nouvelle publication');
    expect(getComposeTitle({})).toBe('Nouvelle publication');
  });

  it('reads a saved post without a known right to change it', () => {
    expect(getComposeTitle({ isSavedPost: true })).toBe('Publication');
  });
});

describe('formatComposeEyebrow', () => {
  it.each([
    ['Nouvelle publication', 'Publications / Nouvelle publication'],
    ['Modifier le brouillon', 'Publications / Modifier le brouillon'],
    ['Publication', 'Publications / Publication'],
    ['  Publication ', 'Publications / Publication'],
  ])('ends the breadcrumb with « %s »', (title, eyebrow) => {
    expect(formatComposeEyebrow(title)).toBe(eyebrow);
  });

  it.each([undefined, '', '   '])('falls back on a new post for the title %j', (title) => {
    expect(formatComposeEyebrow(title)).toBe('Publications / Nouvelle publication');
  });
});
