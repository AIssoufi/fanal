import { describe, expect, it } from 'vitest';

import { namePost } from './posts';

describe('namePost', () => {
  it('names a post by its title, trimmed', () => {
    expect(namePost({ title: '  Ouverture du week-end ', body: 'Texte' })).toBe(
      'Ouverture du week-end',
    );
  });

  it.each([null, '', '   '])('names a post without a title (%j) by its text', (title) => {
    expect(namePost({ title, body: '  Arrivage\n jeudi.  ' })).toBe('Arrivage jeudi.');
  });

  it('cuts a long text between two words, without its last punctuation', () => {
    const body = 'Nos nouvelles suspensions en verre soufflé, arrivent jeudi en boutique.';

    expect(namePost({ title: null, body })).toBe('Nos nouvelles suspensions en verre soufflé…');
  });

  it('keeps a text of exactly 50 characters, and cuts one of 51', () => {
    const fifty = 'a'.repeat(50);

    expect(namePost({ title: null, body: fifty })).toBe(fifty);
    expect(namePost({ title: null, body: `${fifty}b` })).toBe(`${fifty}…`);
  });

  it('keeps a last word that ends at the limit', () => {
    const body = `${'a'.repeat(45)} bcde fin`;

    expect(namePost({ title: null, body })).toBe(`${'a'.repeat(45)} bcde…`);
  });

  it('drops the punctuation before the ellipsis, but keeps a hyphen, as the API does', () => {
    const body = 'L’atelier est ouvert ce samedi de 10 h à 18 h. Venez voir les nouvelles teintes.';

    expect(namePost({ title: null, body })).toBe('L’atelier est ouvert ce samedi de 10 h à 18 h…');
    expect(namePost({ title: null, body: `${'a'.repeat(45)} bcd- efgh` })).toBe(
      `${'a'.repeat(45)} bcd-…`,
    );
  });

  it('cuts a single long word at the limit', () => {
    expect(namePost({ title: null, body: 'a'.repeat(60) })).toBe(`${'a'.repeat(50)}…`);
  });

  it('gives an empty name to an empty post', () => {
    expect(namePost({ title: null, body: '' })).toBe('');
  });
});
