import { describe, expect, it } from 'vitest';

import { formatChooseNetwork, formatConnectionNotice, formatStepLabel } from './utils';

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

describe('formatConnectionNotice', () => {
  it('names the network', () => {
    expect(formatConnectionNotice('linkedin')).toBe(
      'La connexion à LinkedIn est simulée\u00a0: rien n’est envoyé au réseau et aucun mot de passe n’est demandé. Fanal ajoute un compte simulé au nom de l’espace.',
    );
  });

  it.each([undefined, '', 'myspace'])('leaves out an unknown network (%j)', (network) => {
    expect(formatConnectionNotice(network)).toBe(
      'La connexion est simulée\u00a0: rien n’est envoyé au réseau et aucun mot de passe n’est demandé. Fanal ajoute un compte simulé au nom de l’espace.',
    );
  });
});
