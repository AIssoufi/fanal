import { describe, expect, it } from 'vitest';

import type { AccountListResponse, AccountResponse } from '../../../api/types';
import { MOCK_ACCOUNTS } from '../../../mocks/accounts/constants';
import type { AccountSettingsFormValues } from '../types';
import {
  findSignatureIssue,
  formatNameHint,
  formatSettingsMeta,
  isSavedSettings,
  replaceAccount,
  toAccountUpdateRequest,
  toSettingsFormValues,
} from './settings';

/**
 * Returns an account of Maison Lumen of the mocks.
 *
 * @param network Network of the account.
 * @returns The account.
 */
function accountOf(network: AccountResponse['network']): AccountResponse {
  const account = MOCK_ACCOUNTS.find((candidate) => candidate.network === network);
  if (!account) {
    throw new Error(`The mocks have no ${network} account.`);
  }
  return account;
}

/** Facebook page of Maison Lumen, with the settings of the AccountSettings mockup. */
const FACEBOOK = accountOf('facebook');

/** Values of the form of the Facebook page, as the mockup shows them. */
const MOCKUP_VALUES: AccountSettingsFormValues = {
  name: 'Maison Lumen',
  slots: ['09:30', '12:00', '18:00'],
  signature: 'Maison Lumen, atelier de luminaires · #maisonlumen',
  requiresReview: true,
};

describe('findSignatureIssue', () => {
  it.each(['', 'À bientôt', 'a'.repeat(200), ` ${'a'.repeat(200)} \n`, '🌙'.repeat(200)])(
    'takes a signature of up to 200 characters without its blanks (%#)',
    (signature) => {
      expect(findSignatureIssue(signature)).toBeUndefined();
    },
  );

  it.each(['a'.repeat(201), '🌙'.repeat(201)])('refuses 201 characters (%#)', (signature) => {
    expect(findSignatureIssue(signature)).toBe('string_too_long');
  });
});

describe('formatNameHint', () => {
  it.each([
    ['facebook', 'Visible seulement par l’équipe. Le nom de la page sur Facebook ne change pas.'],
    ['youtube', 'Visible seulement par l’équipe. Le nom de la chaîne sur YouTube ne change pas.'],
    ['linkedin', 'Visible seulement par l’équipe. Le nom du compte sur LinkedIn ne change pas.'],
    ['tiktok', 'Visible seulement par l’équipe. Le nom du compte sur TikTok ne change pas.'],
    ['x', 'Visible seulement par l’équipe. Le nom du compte sur X ne change pas.'],
  ])('tells what %s keeps', (network, hint) => {
    expect(formatNameHint(network)).toBe(hint);
  });

  it.each([undefined, 'mastodon', ''])('speaks of the network for %j', (network) => {
    expect(formatNameHint(network)).toBe(
      'Visible seulement par l’équipe. Le nom du compte sur le réseau ne change pas.',
    );
  });
});

describe('formatSettingsMeta', () => {
  it('names the network, the name in Fanal and the handle, as the mockup', () => {
    expect(formatSettingsMeta(FACEBOOK)).toBe('Facebook · Maison Lumen · @maisonlumen');
  });

  it('leaves out what the account lacks', () => {
    const unknown = {
      ...FACEBOOK,
      network: 'mastodon',
      display_name: '',
    } as unknown as AccountResponse;

    expect(formatSettingsMeta(unknown)).toBe('@maisonlumen');
  });

  it('is empty without an account', () => {
    expect(formatSettingsMeta()).toBe('');
  });
});

describe('toSettingsFormValues', () => {
  it('fills the form with the name and the settings of the account', () => {
    expect(toSettingsFormValues(FACEBOOK)).toEqual(MOCKUP_VALUES);
  });

  it('sorts the slots and leaves out those that are not a time', () => {
    const account = {
      ...FACEBOOK,
      settings: { ...FACEBOOK.settings, slots: ['18:00', '9:30', '09:30', '18:00'] },
    };

    expect(toSettingsFormValues(account).slots).toEqual(['09:30', '18:00']);
  });

  it('gives empty values without an account or without settings', () => {
    const empty = { name: '', slots: [], signature: '', requiresReview: false };
    const withoutSettings = { ...FACEBOOK, settings: undefined } as unknown as AccountResponse;

    expect(toSettingsFormValues()).toEqual(empty);
    expect(toSettingsFormValues(withoutSettings)).toEqual({ ...empty, name: 'Maison Lumen' });
  });
});

describe('toAccountUpdateRequest', () => {
  it('sends the four values', () => {
    expect(toAccountUpdateRequest(MOCKUP_VALUES)).toEqual({
      display_name: 'Maison Lumen',
      slots: ['09:30', '12:00', '18:00'],
      signature: 'Maison Lumen, atelier de luminaires · #maisonlumen',
      requires_review: true,
    });
  });

  it('sends a copy of the slots', () => {
    const request = toAccountUpdateRequest(MOCKUP_VALUES);

    expect(request.slots).not.toBe(MOCKUP_VALUES.slots);
  });
});

describe('isSavedSettings', () => {
  it('is false before a save', () => {
    expect(isSavedSettings({ values: MOCKUP_VALUES, savedValues: undefined })).toBe(false);
  });

  it('is true while the values are those saved', () => {
    expect(
      isSavedSettings({
        values: { ...MOCKUP_VALUES, slots: [...MOCKUP_VALUES.slots] },
        savedValues: MOCKUP_VALUES,
      }),
    ).toBe(true);
  });

  it.each([
    { name: 'Lumen' },
    { signature: '' },
    { requiresReview: false },
    { slots: ['09:30', '12:00'] },
    { slots: ['09:30', '12:00', '19:00'] },
    { slots: ['09:30', '12:00', '18:00', '20:00'] },
  ])('is false once a value changes: %j', (change) => {
    expect(
      isSavedSettings({ values: { ...MOCKUP_VALUES, ...change }, savedValues: MOCKUP_VALUES }),
    ).toBe(false);
  });
});

describe('replaceAccount', () => {
  /** Accounts of Maison Lumen, as `GET /accounts` answers them. */
  const LIST: AccountListResponse = { items: [...MOCK_ACCOUNTS] };

  it('puts the account changed at its place', () => {
    const changed = { ...FACEBOOK, display_name: 'Lumen Boutique' };

    const list = replaceAccount({ list: LIST, account: changed });

    expect(list?.items.map(({ display_name: name }) => name)).toEqual(
      MOCK_ACCOUNTS.map(({ id, display_name: name }) =>
        id === FACEBOOK.id ? 'Lumen Boutique' : name,
      ),
    );
    expect(list).not.toBe(LIST);
    expect(LIST.items[0]).toBe(MOCK_ACCOUNTS[0]);
  });

  it('keeps the list when it lacks the account', () => {
    const other = { ...FACEBOOK, id: 'autre' };

    expect(replaceAccount({ list: LIST, account: other })?.items).toEqual(LIST.items);
  });

  it('gives nothing without a list', () => {
    expect(replaceAccount({ account: FACEBOOK })).toBeUndefined();
  });
});
