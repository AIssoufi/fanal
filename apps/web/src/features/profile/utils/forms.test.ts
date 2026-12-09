import { describe, expect, it } from 'vitest';

import type { ProfileResponse } from '../../../api/types';
import {
  isSavedProfile,
  toPasswordChangeRequest,
  toProfileFormValues,
  toProfileUpdateRequest,
} from './forms';

/** Profile of the demo account, as the API answers it. */
const PROFILE: ProfileResponse = {
  id: '6f1d2c3b-4a5e-4f60-8a71-92b3c4d5e6f7',
  name: 'Camille Roux',
  email: 'camille@maisonlumen.fr',
  time_zone: 'Indian/Comoro',
  password_changed_at: '2026-09-03T07:30:00Z',
  has_password: true,
  session_started_at: '2026-12-01T08:15:00Z',
  is_demo: false,
};

/** Values of the card of the demo profile. */
const VALUES = { name: 'Camille Roux', email: 'camille@maisonlumen.fr', timeZone: 'Indian/Comoro' };

describe('toProfileFormValues', () => {
  it('gives the values of the card from the profile', () => {
    expect(toProfileFormValues(PROFILE)).toEqual(VALUES);
  });

  it('gives empty texts and Paris without a profile', () => {
    expect(toProfileFormValues(undefined)).toEqual({
      name: '',
      email: '',
      timeZone: 'Europe/Paris',
    });
  });

  it('gives Paris for an empty time zone, or one the browser does not know', () => {
    expect(toProfileFormValues({ ...PROFILE, time_zone: '' }).timeZone).toBe('Europe/Paris');
    expect(toProfileFormValues({ ...PROFILE, time_zone: 'Europe/Lumen' }).timeZone).toBe(
      'Europe/Paris',
    );
  });
});

describe('toProfileUpdateRequest', () => {
  it('sends the three values with the names of the API', () => {
    expect(toProfileUpdateRequest(VALUES)).toEqual({
      name: 'Camille Roux',
      email: 'camille@maisonlumen.fr',
      time_zone: 'Indian/Comoro',
    });
  });
});

describe('toPasswordChangeRequest', () => {
  it('sends the two passwords with the names of the API', () => {
    expect(
      toPasswordChangeRequest({ currentPassword: 'Lanterne2026', newPassword: 'Phare2027' }),
    ).toEqual({ current_password: 'Lanterne2026', new_password: 'Phare2027' });
  });

  it('leaves the current password out for an account that chooses its first one', () => {
    const body = toPasswordChangeRequest({ currentPassword: undefined, newPassword: 'Phare2027' });

    expect(body).toEqual({ new_password: 'Phare2027' });
    expect(Object.hasOwn(body, 'current_password')).toBe(false);
  });
});

describe('isSavedProfile', () => {
  it('tells that the card holds what it saved', () => {
    expect(isSavedProfile({ values: VALUES, savedValues: { ...VALUES } })).toBe(true);
  });

  it('tells it no more once a value changed', () => {
    expect(isSavedProfile({ values: { ...VALUES, name: 'Camille' }, savedValues: VALUES })).toBe(
      false,
    );
    expect(
      isSavedProfile({ values: { ...VALUES, timeZone: 'Europe/Paris' }, savedValues: VALUES }),
    ).toBe(false);
  });

  it('tells it again when the value typed comes back to the one saved', () => {
    const typedBack = { ...VALUES, name: 'Camille Roux' };

    expect(isSavedProfile({ values: typedBack, savedValues: VALUES })).toBe(true);
  });

  it('tells nothing before a first save', () => {
    expect(isSavedProfile({ values: VALUES, savedValues: undefined })).toBe(false);
  });
});
