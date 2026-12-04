import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from '../mocks/auth/constants';
import { mockAuthState } from '../mocks/auth/state';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { signInWithMocks } from '../test/session';
import { ApiError } from './ApiError';
import { changePassword, profileQueryOptions, readProfile, updateProfile } from './profile';

describe('readProfile', () => {
  it('reads the profile of the signed-in user', async () => {
    await signInWithMocks();

    const profile = await readProfile();

    expect(profile).toMatchObject({
      id: DEMO_ACCOUNT.id,
      name: 'Camille Roux',
      email: 'camille@maisonlumen.fr',
      time_zone: 'Europe/Paris',
      password_changed_at: '2026-09-03T07:30:00Z',
    });
  });

  it('throws the server error of the API', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/me'), () => new HttpResponse(null, { status: 503 })));

    await expect(readProfile()).rejects.toMatchObject({ status: 503 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/me'), () => HttpResponse.error()));

    await expect(readProfile()).rejects.toBeInstanceOf(TypeError);
  });
});

describe('profileQueryOptions', () => {
  it('names the profile in the cache, and reads it', async () => {
    await signInWithMocks();
    const options = profileQueryOptions();

    expect(options.queryKey).toEqual(['profile']);
    await expect(options.queryFn?.({} as never)).resolves.toMatchObject({ name: 'Camille Roux' });
  });
});

describe('updateProfile', () => {
  it('answers the changed profile, as the API stored it', async () => {
    await signInWithMocks();

    const profile = await updateProfile({
      name: 'Camille Roux-Lemaire',
      email: 'C@Lumen.fr',
      time_zone: 'Indian/Comoro',
    });

    expect(profile).toMatchObject({
      name: 'Camille Roux-Lemaire',
      email: 'c@lumen.fr',
      time_zone: 'Indian/Comoro',
    });
  });

  it('throws the problem of a taken address', async () => {
    await signInWithMocks();
    server.use(
      http.patch(apiUrl('/me'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/email-taken', status: 409 },
          { status: 409 },
        ),
      ),
    );

    const error: unknown = await updateProfile({ email: 'ines@atelier-morel.fr' }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409 });
  });
});

describe('changePassword', () => {
  it('changes the password', async () => {
    await signInWithMocks();

    await changePassword({ current_password: 'Lanterne2026', new_password: 'Phare2027' });

    expect(mockAuthState.accounts[0]?.password).toBe('Phare2027');
  });

  it('throws the refusal of a wrong current password', async () => {
    await signInWithMocks();

    const error: unknown = await changePassword({
      current_password: 'Lanterne2027',
      new_password: 'Phare2027',
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'current_password', code: 'wrong_password' }] },
    });
  });

  it('keeps the wait of a 429', async () => {
    await signInWithMocks();
    server.use(
      http.post(apiUrl('/me/password'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
          { status: 429, headers: { 'Retry-After': '600' } },
        ),
      ),
    );

    await expect(
      changePassword({ current_password: 'Lanterne2027', new_password: 'Phare2027' }),
    ).rejects.toMatchObject({ status: 429, retryAfterSeconds: 600 });
  });
});
