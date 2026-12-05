import { describe, expect, it } from 'vitest';

import {
  formatChooseNetwork,
  formatContinueTo,
  formatStepLabel,
  formatWindowNotice,
} from './utils';

describe('formatStepLabel', () => {
  it('counts the steps before the network', () => {
    expect(formatStepLabel('network')).toBe('ÉTAPE 1 SUR 2');
    expect(formatStepLabel('authorize')).toBe('ÉTAPE 2 SUR 2');
  });

  it('tells the end without a step', () => {
    expect(formatStepLabel()).toBe('TERMINÉ');
    expect(formatStepLabel(undefined)).toBe('TERMINÉ');
  });
});

describe('formatChooseNetwork', () => {
  it('names the workspace', () => {
    expect(formatChooseNetwork('Maison Lumen')).toBe(
      'Choisissez le réseau du compte à ajouter à l’espace Maison Lumen.',
    );
  });

  it('trims the name', () => {
    expect(formatChooseNetwork('  Maison Lumen ')).toBe(
      'Choisissez le réseau du compte à ajouter à l’espace Maison Lumen.',
    );
  });

  it.each([undefined, '', '   '])('falls back on « de travail » for %j', (name) => {
    expect(formatChooseNetwork(name)).toBe(
      'Choisissez le réseau du compte à ajouter à l’espace de travail.',
    );
  });
});

describe('formatWindowNotice', () => {
  it('names the network', () => {
    expect(formatWindowNotice('linkedin')).toBe(
      'Une fenêtre LinkedIn va s’ouvrir. Connectez-vous avec le compte qui gère la page, puis autorisez Fanal.',
    );
  });

  it.each([undefined, '', 'myspace'])('leaves out an unknown network (%j)', (network) => {
    expect(formatWindowNotice(network)).toBe(
      'Une fenêtre va s’ouvrir. Connectez-vous avec le compte qui gère la page, puis autorisez Fanal.',
    );
  });
});

describe('formatContinueTo', () => {
  it.each([
    ['facebook', 'Continuer vers Facebook'],
    ['x', 'Continuer vers X'],
    ['tiktok', 'Continuer vers TikTok'],
  ])('names the network %s', (network, label) => {
    expect(formatContinueTo(network)).toBe(label);
  });

  it.each([undefined, '', 'Facebook'])(
    'says « Continuer » for an unknown network (%j)',
    (network) => {
      expect(formatContinueTo(network)).toBe('Continuer');
    },
  );
});
