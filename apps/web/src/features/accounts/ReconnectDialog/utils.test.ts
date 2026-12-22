import { describe, expect, it } from 'vitest';

import { formatReconnectTitle, formatRenewalNotice } from './utils';

/** First sentence of the notice, for TikTok. */
const TIKTOK_SIMULATED =
  'La connexion à TikTok est simulée\u00a0: rien n’est envoyé au réseau et aucun mot de passe n’est demandé.';

describe('formatReconnectTitle', () => {
  it('names the network of the account', () => {
    expect(formatReconnectTitle({ network: 'tiktok' })).toBe('Reconnecter TikTok');
    expect(formatReconnectTitle({ network: 'linkedin', isDone: false })).toBe(
      'Reconnecter LinkedIn',
    );
  });

  it.each([undefined, '', 'myspace'])(
    'names the account for an unknown network (%j)',
    (network) => {
      expect(formatReconnectTitle({ network })).toBe('Reconnecter le compte');
    },
  );

  it('tells the account renewed', () => {
    expect(formatReconnectTitle({ network: 'tiktok', isDone: true })).toBe('Compte reconnecté');
    expect(formatReconnectTitle({ isDone: true })).toBe('Compte reconnecté');
  });
});

describe('formatRenewalNotice', () => {
  it('tells the end to come, as the Reconnect mockup', () => {
    expect(formatRenewalNotice({ network: 'tiktok', state: { kind: 'expiring', days: 5 } })).toBe(
      `${TIKTOK_SIMULATED} Sans renouvellement, la connexion s’arrêtera dans 5 jours.`,
    );
  });

  it('tells an end tomorrow or today', () => {
    expect(formatRenewalNotice({ network: 'tiktok', state: { kind: 'expiring', days: 1 } })).toBe(
      `${TIKTOK_SIMULATED} Sans renouvellement, la connexion s’arrêtera demain.`,
    );
    expect(formatRenewalNotice({ network: 'tiktok', state: { kind: 'expiring', days: 0 } })).toBe(
      `${TIKTOK_SIMULATED} Sans renouvellement, la connexion s’arrêtera aujourd’hui.`,
    );
  });

  it('tells a connection that stopped', () => {
    expect(formatRenewalNotice({ network: 'tiktok', state: { kind: 'expired' } })).toBe(
      `${TIKTOK_SIMULATED} La connexion s’est arrêtée\u00a0: Fanal ne publie plus sur ce compte.`,
    );
  });

  it('gives the first sentence alone for an account still connected, as without a state', () => {
    expect(formatRenewalNotice({ network: 'tiktok', state: { kind: 'connected' } })).toBe(
      TIKTOK_SIMULATED,
    );
    expect(formatRenewalNotice({ network: 'tiktok' })).toBe(TIKTOK_SIMULATED);
  });

  it('names no unknown network', () => {
    expect(formatRenewalNotice({})).toBe(
      'La connexion est simulée\u00a0: rien n’est envoyé au réseau et aucun mot de passe n’est demandé.',
    );
  });
});
