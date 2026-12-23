import { describe, expect, it } from 'vitest';

import type { PostResponse } from '../../../api/types';
import {
  draftTitleOf,
  formatChange,
  formatDeleteTitle,
  formatDraftCount,
  formatNetworkNames,
  formatThreadBadge,
  networksOf,
  threadSizeOf,
} from './labels';

/**
 * Builds the accounts of a post on networks.
 *
 * @param networks Networks of the accounts, possibly unknown to the interface.
 * @returns The targets of the post.
 */
function targetsOn(...networks: string[]): PostResponse['targets'] {
  return networks.map((network, index) => ({
    account_id: String(index),
    network: network as PostResponse['targets'][number]['network'],
    display_name: 'Maison Lumen',
    handle: '@maisonlumen',
    status: 'pending',
    published_at: null,
    network_answer: null,
    attempts: 0,
    first_attempt_at: null,
    last_attempt_at: null,
  }));
}

describe('formatDraftCount', () => {
  it.each([
    [0, 'Aucun brouillon'],
    [1, '1 brouillon'],
    [2, '2 brouillons'],
    [42, '42 brouillons'],
    [-1, 'Aucun brouillon'],
    [1.5, 'Aucun brouillon'],
    [Number.NaN, 'Aucun brouillon'],
  ])('writes %s drafts as %j', (count, label) => {
    expect(formatDraftCount(count)).toBe(label);
  });
});

describe('threadSizeOf', () => {
  it.each([
    [[], 0],
    [['Étape 2'], 2],
    [['Étape 2', 'Étape 3'], 3],
  ])('counts %j as %i messages', (thread, size) => {
    expect(threadSizeOf({ thread })).toBe(size);
  });

  it('counts no thread when the API sends none', () => {
    expect(threadSizeOf({ thread: undefined as unknown as string[] })).toBe(0);
  });
});

describe('formatThreadBadge', () => {
  it('writes the badge of the mockup', () => {
    expect(formatThreadBadge(3)).toBe('Fil de 3 messages');
  });
});

describe('networksOf and formatNetworkNames', () => {
  it('lists each network once, in the order of the API', () => {
    const post = { targets: targetsOn('youtube', 'tiktok', 'youtube') };

    expect(networksOf(post)).toEqual(['youtube', 'tiktok']);
    expect(formatNetworkNames(post)).toBe('YouTube, TikTok');
  });

  it('leaves out a network that the interface does not know', () => {
    const post = { targets: targetsOn('instagram', 'x') };

    expect(networksOf(post)).toEqual(['x']);
    expect(formatNetworkNames(post)).toBe('X');
  });

  it('writes nothing for a post without account', () => {
    expect(formatNetworkNames({ targets: [] })).toBe('');
  });
});

describe('draftTitleOf and formatDeleteTitle', () => {
  it('names a draft by its trimmed title', () => {
    const post = { title: '  Live depuis l’atelier ' };

    expect(draftTitleOf(post)).toBe('Live depuis l’atelier');
    expect(formatDeleteTitle(post)).toBe(
      'Supprimer le brouillon «\u00a0Live depuis l’atelier\u00a0»\u00a0?',
    );
  });

  it.each([null, '', '   '])('names a draft without title %j', (title) => {
    expect(draftTitleOf({ title })).toBe('Sans titre');
    expect(formatDeleteTitle({ title })).toBe('Supprimer ce brouillon\u00a0?');
  });
});

describe('formatChange', () => {
  it('tells when and by whom the draft changed', () => {
    expect(formatChange({ changedAgo: 'il y a 2 h', authorName: 'Camille Roux' })).toBe(
      'Modifié il y a 2 h par Camille Roux',
    );
  });

  it.each([null, undefined, '  '])('names an author %j « un ancien membre »', (authorName) => {
    expect(formatChange({ changedAgo: 'hier', authorName })).toBe(
      'Modifié hier par un ancien membre',
    );
  });

  it.each([undefined, ''])('writes nothing for an unknown date %j', (changedAgo) => {
    expect(formatChange({ changedAgo, authorName: 'Camille Roux' })).toBeUndefined();
  });
});
