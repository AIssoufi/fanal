import { describe, expect, it } from 'vitest';

import { formatTopPostDetails, getTopPostName } from './posts';

/** Time zone of the tests, that of the mockups. */
const PARIS = 'Europe/Paris';

describe('getTopPostName', () => {
  it('names a post by its title, without its outer blanks', () => {
    expect(getTopPostName({ title: '  Coulisses de l’atelier ', body: 'Texte' })).toBe(
      'Coulisses de l’atelier',
    );
  });

  it('names a post without title by its text on one line', () => {
    expect(getTopPostName({ title: null, body: 'Une journée\n\nà l’atelier.' })).toBe(
      'Une journée à l’atelier.',
    );
    expect(getTopPostName({ title: '   ', body: 'Ouverture' })).toBe('Ouverture');
  });

  it('writes "Sans titre" without title nor text', () => {
    expect(getTopPostName({ title: null, body: ' \n ' })).toBe('Sans titre');
    expect(getTopPostName(undefined)).toBe('Sans titre');
  });
});

describe('formatTopPostDetails', () => {
  it('writes the network and the day, the first of the month as an ordinal', () => {
    expect(
      formatTopPostDetails({
        network: 'linkedin',
        publishedAt: '2026-12-01T08:30:00Z',
        timeZone: PARIS,
      }),
    ).toBe('LinkedIn · 1er déc.');
    expect(
      formatTopPostDetails({
        network: 'tiktok',
        publishedAt: '2026-11-24T17:00:00Z',
        timeZone: PARIS,
      }),
    ).toBe('TikTok · 24 nov.');
  });

  it('writes the day in the time zone of the user', () => {
    expect(
      formatTopPostDetails({
        network: 'x',
        publishedAt: '2026-11-30T23:30:00Z',
        timeZone: PARIS,
      }),
    ).toBe('X · 1er déc.');
    expect(
      formatTopPostDetails({
        network: 'x',
        publishedAt: '2026-11-30T23:30:00Z',
        timeZone: 'UTC',
      }),
    ).toBe('X · 30 nov.');
  });

  it('writes only what is known', () => {
    expect(
      formatTopPostDetails({
        network: 'mastodon',
        publishedAt: '2026-11-24T17:00:00Z',
        timeZone: PARIS,
      }),
    ).toBe('24 nov.');
    expect(
      formatTopPostDetails({ network: 'facebook', publishedAt: 'hier', timeZone: PARIS }),
    ).toBe('Facebook');
    expect(formatTopPostDetails({ network: undefined, publishedAt: null, timeZone: PARIS })).toBe(
      '',
    );
  });
});
