import { describe, expect, it } from 'vitest';

import { ACCOUNT_DELETION_OUTCOMES } from '../constants';
import { isAccountDeletionOutcome, parseProfileSearch } from './profile';

/** Values that the API never writes in `?suppression=`. */
const REFUSED_VALUES = [
  undefined,
  null,
  '',
  'CONFIRME',
  ' confirme',
  'supprime',
  'sans-espace',
  0,
  true,
  ['confirme'],
  { suppression: 'confirme' },
];

describe('isAccountDeletionOutcome', () => {
  it.each(ACCOUNT_DELETION_OUTCOMES)('accepts "%s"', (outcome) => {
    expect(isAccountDeletionOutcome(outcome)).toBe(true);
  });

  it.each(REFUSED_VALUES)('refuses %j', (value) => {
    expect(isAccountDeletionOutcome(value)).toBe(false);
  });
});

describe('parseProfileSearch', () => {
  it.each(ACCOUNT_DELETION_OUTCOMES)('keeps the outcome "%s"', (suppression) => {
    expect(parseProfileSearch({ suppression })).toStrictEqual({ suppression });
  });

  it.each(REFUSED_VALUES)('sets the outcome to undefined for %j', (suppression) => {
    expect(parseProfileSearch({ suppression })).toStrictEqual({ suppression: undefined });
  });

  it('leaves the other parameters out', () => {
    expect(parseProfileSearch({ vue: 'mois' })).toStrictEqual({ suppression: undefined });
  });
});
