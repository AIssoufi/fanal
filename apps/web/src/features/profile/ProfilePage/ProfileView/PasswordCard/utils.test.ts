import { describe, expect, it } from 'vitest';

import { getPasswordCardContent } from './utils';

/** Line of the card of an account with a password, before any save. */
const AGE_INFO = 'Modifié pour la dernière fois il y a 3 mois.';

/** Content of the card of an account created with Google, from the decision on #148. */
const GOOGLE_CONTENT = {
  needsCurrentPassword: false,
  info: 'Vous vous connectez avec Google. Ajoutez un mot de passe pour pouvoir aussi vous connecter avec votre e-mail.',
  editLabel: 'Choisir un mot de passe',
};

describe('getPasswordCardContent', () => {
  it('gives the card of an account with a password, with the age of its password', () => {
    expect(getPasswordCardContent({ hasPassword: true, ageInfo: AGE_INFO })).toEqual({
      needsCurrentPassword: true,
      info: AGE_INFO,
      editLabel: 'Modifier le mot de passe',
    });
  });

  it('gives the state « Compte Google » to an account without a password', () => {
    expect(getPasswordCardContent({ hasPassword: false, ageInfo: AGE_INFO })).toEqual(
      GOOGLE_CONTENT,
    );
  });

  it('gives the card of an account with a password once the first one is chosen', () => {
    expect(
      getPasswordCardContent({ hasPassword: false, lastSave: 'chosen', ageInfo: AGE_INFO }),
    ).toEqual({
      needsCurrentPassword: true,
      info: 'Mot de passe enregistré à l’instant.',
      editLabel: 'Modifier le mot de passe',
    });
  });

  it('keeps the line of the first password once the profile says the account has one', () => {
    expect(getPasswordCardContent({ hasPassword: true, lastSave: 'chosen' }).info).toBe(
      'Mot de passe enregistré à l’instant.',
    );
  });

  it('tells a password changed on this page', () => {
    expect(
      getPasswordCardContent({ hasPassword: true, lastSave: 'changed', ageInfo: AGE_INFO }).info,
    ).toBe('Mot de passe mis à jour à l’instant.');
  });

  it.each([undefined, null, 'false', 0, {}])(
    'keeps the card of an account with a password for %j',
    (hasPassword) => {
      expect(getPasswordCardContent({ hasPassword, ageInfo: AGE_INFO })).toMatchObject({
        needsCurrentPassword: true,
        info: AGE_INFO,
      });
    },
  );

  it('leaves the line out without the age of the password', () => {
    expect(getPasswordCardContent({}).info).toBeUndefined();
  });
});
