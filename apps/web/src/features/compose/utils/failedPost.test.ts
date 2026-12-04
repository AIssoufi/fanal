import { describe, expect, it } from 'vitest';

import type { PostTargetResponse } from '../../../api/types';
import {
  formatClockHour,
  formatFailureBadge,
  formatPostLine,
  formatTargetMeta,
  formatTriesSummary,
  getFailureScreenState,
  getUnpublishedNetworks,
  listNetworkNames,
  namePost,
} from './failedPost';

/** Time zone of the tests. */
const PARIS = 'Europe/Paris';

/**
 * Builds an account of a post, on X and failed after 5 tries by default.
 *
 * @param values Values that differ from the default.
 * @returns The account, as the API answers it.
 */
function target(values: Partial<PostTargetResponse> = {}): PostTargetResponse {
  return {
    account_id: 'x-account',
    network: 'x',
    display_name: 'Maison Lumen',
    handle: '@maisonlumen',
    status: 'failed',
    published_at: null,
    network_answer: 'X a refusé la publication.',
    attempts: 5,
    first_attempt_at: '2026-12-05T09:00:00Z',
    last_attempt_at: '2026-12-05T09:21:00Z',
    ...values,
  };
}

describe('getFailureScreenState', () => {
  it.each([
    ['failed', 'failed'],
    ['scheduled', 'sendingAgain'],
    ['published', 'online'],
    ['draft', 'failed'],
  ] as const)('reads %s as %s', (status, expected) => {
    expect(getFailureScreenState(status)).toBe(expected);
  });
});

describe('listNetworkNames', () => {
  it.each([
    [[], ''],
    [['x'], 'X'],
    [['facebook', 'x'], 'Facebook et X'],
    [['facebook', 'linkedin', 'x'], 'Facebook, LinkedIn et X'],
  ] as const)('writes %j as %j', (networks, expected) => {
    expect(listNetworkNames(networks)).toBe(expected);
  });
});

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

describe('formatPostLine', () => {
  it('writes the name and the planned date of the PublishFailed mockup', () => {
    const post = { title: 'Ouverture du week-end', body: '', scheduled_at: '2026-12-05T09:00:00Z' };

    expect(formatPostLine({ post, timeZone: PARIS })).toBe(
      '« Ouverture du week-end » · samedi 5 décembre à 10 h 00',
    );
  });

  it.each([null, 'pas une date'])('leaves out a missing or malformed date, %j', (scheduledAt) => {
    const post = { title: 'Ouverture du week-end', body: '', scheduled_at: scheduledAt };

    expect(formatPostLine({ post, timeZone: PARIS })).toBe('« Ouverture du week-end »');
  });
});

describe('formatFailureBadge', () => {
  it.each([
    [1, 'Échec sur 1 réseau'],
    [2, 'Échec sur 2 réseaux'],
    [0, 'Échec sur 0 réseau'],
  ])('writes %s network(s)', (count, expected) => {
    expect(formatFailureBadge(count)).toBe(expected);
  });
});

describe('getUnpublishedNetworks', () => {
  it('lists the failed and pending networks, in the order of the design system, once each', () => {
    const targets = [
      target({ network: 'x' }),
      target({ network: 'facebook', status: 'published' }),
      target({ network: 'linkedin', status: 'pending' }),
      target({ network: 'x', account_id: 'other' }),
    ];

    expect(getUnpublishedNetworks(targets)).toEqual(['linkedin', 'x']);
    expect(getUnpublishedNetworks([])).toEqual([]);
  });
});

describe('formatClockHour', () => {
  it('writes the time on the clock of the user', () => {
    expect(formatClockHour({ value: '2026-12-05T09:21:00Z', timeZone: PARIS })).toBe('10 h 21');
  });

  it.each([null, undefined, '', 'demain'])('gives nothing for %j', (value) => {
    expect(formatClockHour({ value, timeZone: PARIS })).toBeUndefined();
  });
});

describe('formatTargetMeta', () => {
  it.each([
    [target(), false, '5 tentatives, dernière à 10 h 21'],
    [target({ attempts: 2 }), false, '2 tentatives, dernière à 10 h 21'],
    [target({ attempts: 1 }), false, '1 tentative à 10 h 21'],
    [target({ attempts: 0 }), false, undefined],
    [target({ last_attempt_at: null }), false, undefined],
    [
      target({ status: 'published', published_at: '2026-12-05T09:00:00Z' }),
      false,
      'Publiée à 10 h 00',
    ],
    [
      target({ status: 'published', published_at: '2026-12-05T09:00:00Z' }),
      true,
      'Publiée à l’instant',
    ],
    [target({ status: 'published', published_at: null }), false, undefined],
    [target({ status: 'pending' }), false, 'Nouvel essai en cours'],
  ])('writes %j, just published: %s, as %j', (value, isJustPublished, expected) => {
    expect(formatTargetMeta({ target: value, isJustPublished, timeZone: PARIS })).toBe(expected);
  });
});

describe('formatTriesSummary', () => {
  it('sums up the tries of the PublishFailed mockup', () => {
    const targets = [target(), target({ network: 'facebook', status: 'published', attempts: 1 })];

    expect(formatTriesSummary({ targets, timeZone: PARIS })).toBe(
      'Fanal a fait 5 tentatives entre 10 h 00 et 10 h 21, puis s’est arrêté pour éviter un envoi en double.',
    );
  });

  it('takes the most tries, the first start and the last of several failed accounts', () => {
    const targets = [
      target({ attempts: 3, first_attempt_at: '2026-12-05T09:05:00Z' }),
      target({
        network: 'linkedin',
        attempts: 5,
        first_attempt_at: '2026-12-05T09:00:00Z',
        last_attempt_at: '2026-12-05T09:36:00Z',
      }),
    ];

    expect(formatTriesSummary({ targets, timeZone: PARIS })).toBe(
      'Fanal a fait 5 tentatives entre 10 h 00 et 10 h 36, puis s’est arrêté pour éviter un envoi en double.',
    );
  });

  it.each([
    ['no failed account', [target({ status: 'published' })]],
    ['no account', []],
    ['a single try', [target({ attempts: 1 })]],
    ['no times', [target({ first_attempt_at: null, last_attempt_at: null })]],
  ])('sums up nothing with %s', (_case, targets) => {
    expect(formatTriesSummary({ targets, timeZone: PARIS })).toBeUndefined();
  });
});
