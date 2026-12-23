import { describe, expect, it } from 'vitest';

import { getInfoMessage } from './utils';

describe('getInfoMessage', () => {
  it('names the member who chooses a new date', () => {
    expect(getInfoMessage({ outcome: 'pastDate', submitterName: ' Hugo Martin ' })).toBe(
      'Sa date prévue est passée. Demandez des modifications pour que Hugo Martin choisisse une nouvelle date.',
    );
  });

  it.each([undefined, '', '   '])(
    'names no one for a member without a name %j',
    (submitterName) => {
      expect(getInfoMessage({ outcome: 'pastDate', submitterName })).toBe(
        'Sa date prévue est passée. Demandez des modifications pour choisir une nouvelle date.',
      );
    },
  );

  it('tells that another decision was taken', () => {
    expect(getInfoMessage({ outcome: 'decided', submitterName: 'Hugo Martin' })).toBe(
      'Cette publication a déjà reçu une décision. Rechargez la page pour la voir.',
    );
  });

  it('tells a post that cannot go out', () => {
    expect(getInfoMessage({ outcome: 'notReady' })).toBe(
      'Cette publication ne peut pas partir telle quelle\u00a0: demandez des modifications.',
    );
  });

  it.each(['failed', 'commentRefused'] as const)('gives no message for %s', (outcome) => {
    expect(getInfoMessage({ outcome })).toBeUndefined();
  });
});
