import { describe, expect, it } from 'vitest';

import type { AccountResponse } from '../../../api/types';
import { mockAccountOn } from '../../../test/accounts';
import { formatUsualSlots, getUsualSlots } from './slots';

/**
 * Builds the LinkedIn page of the mocks with other settings, which a bad answer may give.
 *
 * @param settings Settings of the account.
 * @returns The account.
 */
function linkedinWith(settings: unknown): AccountResponse {
  return { ...mockAccountOn('linkedin'), settings: settings as AccountResponse['settings'] };
}

describe('getUsualSlots', () => {
  it('gives the slots of the Facebook page of the AccountSettings mockup', () => {
    expect(getUsualSlots([mockAccountOn('facebook')])).toEqual(['09:30', '12:00', '18:00']);
  });

  it('gathers the slots of the chosen accounts, sorted, each once', () => {
    const accounts = [
      mockAccountOn('facebook'),
      linkedinWith({ slots: ['18:00', '07:45', '12:00'] }),
    ];

    expect(getUsualSlots(accounts)).toEqual(['07:45', '09:30', '12:00', '18:00']);
  });

  it('leaves out the values that are not a time', () => {
    const accounts = [linkedinWith({ slots: ['9:30', '25:00', 930, null, '', '08:15'] })];

    expect(getUsualSlots(accounts)).toEqual(['08:15']);
  });

  it.each([undefined, null, 'oui', {}, { slots: '09:30' }, { slots: null }])(
    'reads the settings %j as no slot',
    (settings) => {
      expect(getUsualSlots([linkedinWith(settings)])).toEqual([]);
    },
  );

  it('gives none without accounts, or for accounts without slots', () => {
    expect(getUsualSlots([])).toEqual([]);
    expect(getUsualSlots([mockAccountOn('x')])).toEqual([]);
  });
});

describe('formatUsualSlots', () => {
  it('writes the sentence of the MobileCompose mockup', () => {
    expect(formatUsualSlots(['09:30', '12:00', '18:00'])).toBe(
      'Créneaux habituels\u00a0: 09 h 30, 12 h 00, 18 h 00',
    );
  });

  it('writes one slot alone', () => {
    expect(formatUsualSlots(['07:05'])).toBe('Créneaux habituels\u00a0: 07 h 05');
  });
});
