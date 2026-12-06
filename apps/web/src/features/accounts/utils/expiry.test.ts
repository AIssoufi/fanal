import { describe, expect, it } from 'vitest';

import type { ConnectionState } from '../types';
import {
  countCalendarDays,
  formatCardState,
  formatExpiryDelay,
  formatRowState,
  needsReconnection,
  readConnectionState,
} from './expiry';

/** Time of the seed of the demo, 3 December 2026 at 08:00 in Paris. */
const NOW = new Date('2026-12-03T07:00:00Z');

describe('countCalendarDays', () => {
  it('counts the days of the calendar, whatever the times', () => {
    expect(
      countCalendarDays({
        from: new Date('2026-12-03T22:00:00Z'),
        to: new Date('2026-12-04T00:30:00Z'),
        timeZone: 'Europe/Paris',
      }),
    ).toBe(1);
    expect(
      countCalendarDays({
        from: new Date('2026-12-03T00:00:00Z'),
        to: new Date('2026-12-03T22:59:00Z'),
        timeZone: 'Europe/Paris',
      }),
    ).toBe(0);
  });

  it('follows the calendar of the time zone of the user', () => {
    const from = new Date('2026-12-03T23:30:00Z');
    const to = new Date('2026-12-04T01:00:00Z');

    expect(countCalendarDays({ from, to, timeZone: 'Europe/Paris' })).toBe(0);
    expect(countCalendarDays({ from, to, timeZone: 'America/New_York' })).toBe(0);
    expect(countCalendarDays({ from, to, timeZone: 'UTC' })).toBe(1);
  });

  it('counts the days of a change of hour as whole days', () => {
    expect(
      countCalendarDays({
        from: new Date('2027-03-27T12:00:00Z'),
        to: new Date('2027-03-29T12:00:00Z'),
        timeZone: 'Europe/Paris',
      }),
    ).toBe(2);
  });

  it('counts backwards when the second date comes first', () => {
    expect(countCalendarDays({ from: NOW, to: new Date('2026-12-01T07:00:00Z') })).toBe(-2);
  });

  it('takes Paris for a missing or unknown time zone', () => {
    const from = new Date('2026-12-03T22:30:00Z');
    const to = new Date('2026-12-03T23:30:00Z');

    expect(countCalendarDays({ from, to, timeZone: 'UTC' })).toBe(0);
    expect(countCalendarDays({ from, to })).toBe(1);
    expect(countCalendarDays({ from, to, timeZone: 'Mars/Olympus' })).toBe(1);
  });

  it('counts nothing for an invalid date', () => {
    expect(countCalendarDays({ from: new Date(Number.NaN), to: NOW })).toBeUndefined();
    expect(countCalendarDays({ from: NOW, to: new Date('demain') })).toBeUndefined();
  });

  it('counts whole periods of 24 hours for a date the calendar cannot place', () => {
    const far = new Date(8.64e15);

    expect(countCalendarDays({ from: new Date(far.getTime() - 3 * 86_400_000), to: far })).toBe(3);
    expect(countCalendarDays({ from: new Date(far.getTime() - 3.6 * 86_400_000), to: far })).toBe(
      3,
    );
  });
});

describe('readConnectionState', () => {
  it('tells an account that the API says expired, whatever its end', () => {
    expect(
      readConnectionState({
        account: { status: 'expired', expires_at: '2027-02-01T07:00:00Z' },
        now: NOW,
      }),
    ).toEqual({ kind: 'expired' });
  });

  it('tells an account whose token ended, from its end exactly', () => {
    expect(
      readConnectionState({
        account: { status: 'connected', expires_at: NOW.toISOString() },
        now: NOW,
      }),
    ).toEqual({ kind: 'expired' });
    expect(
      readConnectionState({
        account: { status: 'connected', expires_at: '2026-12-03T07:00:00.001Z' },
        now: NOW,
      }),
    ).toEqual({ kind: 'expiring', days: 0 });
  });

  it('counts the days left before an end within a week', () => {
    const account = { status: 'connected' as const, expires_at: '2026-12-08T07:00:00Z' };

    expect(readConnectionState({ account, now: NOW })).toEqual({ kind: 'expiring', days: 5 });
    expect(
      readConnectionState({
        account: { ...account, expires_at: '2026-12-10T22:59:00Z' },
        now: NOW,
        timeZone: 'Europe/Paris',
      }),
    ).toEqual({ kind: 'expiring', days: 7 });
  });

  it('tells an account connected when its end is more than a week away', () => {
    expect(
      readConnectionState({
        account: { status: 'connected', expires_at: '2026-12-10T23:00:00Z' },
        now: NOW,
        timeZone: 'Europe/Paris',
      }),
    ).toEqual({ kind: 'connected' });
  });

  it.each([null, undefined, '', 'demain'])(
    'tells an account connected without an end it can read: %s',
    (expiresAt) => {
      expect(
        readConnectionState({ account: { status: 'connected', expires_at: expiresAt }, now: NOW }),
      ).toEqual({ kind: 'connected' });
    },
  );

  it('counts an invalid current time as now', () => {
    const inSixDays = new Date(Date.now() + 6 * 86_400_000 - 60_000).toISOString();
    const ended = new Date(Date.now() - 60_000).toISOString();

    expect(
      readConnectionState({
        account: { status: 'connected', expires_at: ended },
        now: new Date(Number.NaN),
      }),
    ).toEqual({ kind: 'expired' });
    expect(
      readConnectionState({
        account: { status: 'connected', expires_at: inSixDays },
        now: new Date(Number.NaN),
      }).kind,
    ).toBe('expiring');
  });

  it('tells a missing account connected', () => {
    expect(readConnectionState({})).toEqual({ kind: 'connected' });
  });
});

describe('needsReconnection', () => {
  it.each<[ConnectionState, boolean]>([
    [{ kind: 'connected' }, false],
    [{ kind: 'expiring', days: 5 }, true],
    [{ kind: 'expired' }, true],
  ])('asks to reconnect %o: %s', (state, expected) => {
    expect(needsReconnection(state)).toBe(expected);
  });
});

describe('formatExpiryDelay', () => {
  it.each([
    [5, 'dans 5 jours'],
    [2, 'dans 2 jours'],
    [1, 'demain'],
    [0, 'aujourd’hui'],
    [-1, 'aujourd’hui'],
  ])('tells an end in %i days: %s', (days, delay) => {
    expect(formatExpiryDelay(days)).toBe(delay);
  });
});

describe('formatCardState', () => {
  it.each<[ConnectionState, string]>([
    [{ kind: 'connected' }, 'Connecté'],
    [{ kind: 'expiring', days: 5 }, 'Connexion expire dans 5 jours'],
    [{ kind: 'expiring', days: 1 }, 'La connexion expire demain'],
    [{ kind: 'expired' }, 'Connexion expirée'],
  ])('tells %o on the card', (state, label) => {
    expect(formatCardState(state)).toBe(label);
  });
});

describe('formatRowState', () => {
  it.each<[ConnectionState, string]>([
    [{ kind: 'connected' }, 'Connecté'],
    [{ kind: 'expiring', days: 5 }, 'Expire dans 5 jours'],
    [{ kind: 'expiring', days: 0 }, 'Expire aujourd’hui'],
    [{ kind: 'expired' }, 'Connexion expirée'],
  ])('tells %o in the Reconnect dialog', (state, label) => {
    expect(formatRowState(state)).toBe(label);
  });
});
