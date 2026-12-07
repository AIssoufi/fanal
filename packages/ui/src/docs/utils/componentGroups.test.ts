import { describe, expect, it } from 'vitest';

import { childOrder, listComponentGroups } from './componentGroups';

/** Order of the tests, shaped as the one of the sidebar. */
const ORDER = [
  'Accueil',
  'Composants',
  ['Actions', ['Button', 'IconButton'], 'Retours', ['Banner', 'Toast']],
];

describe('childOrder', () => {
  it('reads the children of an entry', () => {
    expect(childOrder({ order: ORDER, name: 'Composants' })).toEqual([
      'Actions',
      ['Button', 'IconButton'],
      'Retours',
      ['Banner', 'Toast'],
    ]);
  });

  it('has no children for an entry without them, or a missing one', () => {
    expect(childOrder({ order: ORDER, name: 'Accueil' })).toEqual([]);
    expect(childOrder({ order: ORDER, name: 'Guides' })).toEqual([]);
    expect(childOrder({ order: [], name: 'Composants' })).toEqual([]);
  });
});

describe('listComponentGroups', () => {
  it('groups the components in the order of the sidebar', () => {
    const groups = listComponentGroups({
      titles: [
        'Composants/Retours/Toast',
        'Composants/Actions/IconButton',
        'Composants/Retours/Banner',
        'Composants/Actions/Button',
      ],
      root: 'Composants',
      order: ORDER,
    });

    expect(groups).toEqual([
      {
        name: 'Actions',
        firstTitle: 'Composants/Actions/Button',
        components: ['Button', 'IconButton'],
      },
      {
        name: 'Retours',
        firstTitle: 'Composants/Retours/Banner',
        components: ['Banner', 'Toast'],
      },
    ]);
  });

  it('puts what the order misses at the end, in the order of the titles', () => {
    const groups = listComponentGroups({
      titles: ['Composants/Données/Card', 'Composants/Actions/Menu', 'Composants/Actions/Button'],
      root: 'Composants',
      order: ORDER,
    });

    expect(groups.map(({ name, components }) => [name, components])).toEqual([
      ['Actions', ['Button', 'Menu']],
      ['Données', ['Card']],
    ]);
  });

  it('counts a component of several story files once, and tolerates spaces', () => {
    const groups = listComponentGroups({
      titles: ['Composants/Actions/Button', 'Composants / Actions / Button'],
      root: 'Composants',
      order: ORDER,
    });

    expect(groups).toEqual([
      { name: 'Actions', firstTitle: 'Composants/Actions/Button', components: ['Button'] },
    ]);
  });

  it.each([
    ['a page', 'Accueil'],
    ['a foundation', 'Fondations/Icônes'],
    ['a group without a name', 'Composants/Actions'],
    ['a title too deep', 'Composants/Actions/Button/Icon'],
    ['an empty group', 'Composants//Button'],
    ['an empty title', ''],
    ['a missing title', undefined],
    ['a null title', null],
  ])('leaves %s out', (_case, title) => {
    expect(listComponentGroups({ titles: [title], root: 'Composants', order: ORDER })).toEqual([]);
  });

  it('keeps the order of the titles without an order', () => {
    const groups = listComponentGroups({
      titles: ['Composants/Retours/Toast', 'Composants/Actions/Button'],
      root: 'Composants',
      order: [],
    });

    expect(groups.map(({ name }) => name)).toEqual(['Retours', 'Actions']);
  });
});
