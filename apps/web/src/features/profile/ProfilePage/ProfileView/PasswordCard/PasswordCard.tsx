import { Card } from '@fanal/ui';
import { useState } from 'react';

import { PROFILE_TEXTS } from '../../../constants/texts';
import { formatPasswordAge } from '../../../utils/dates';
import { PasswordForm } from './PasswordForm/PasswordForm';
import { PasswordSummary } from './PasswordSummary/PasswordSummary';
import type { PasswordSave } from './types';
import { getPasswordCardContent } from './utils';

/** Props of {@link PasswordCard}. */
export interface PasswordCardProps {
  /** When the password last changed, in ISO 8601. Without it, the card does not tell it. */
  passwordChangedAt?: string;
  /**
   * Whether the account has a password, as `has_password` of the profile. `false` for an account
   * created with Google, which the card offers to choose one, without a current password.
   *
   * @default true
   */
  hasPassword?: boolean;
  /**
   * Current date, from which the card counts how long ago the password changed.
   *
   * @default new Date()
   */
  now?: Date;
}

/**
 * "Mot de passe" card of the Profile mockup. Closed, it tells how long ago the password changed
 * and offers to change it; open, it holds the form of a new password. Once changed, it closes on
 * "Mot de passe mis à jour à l’instant.". The focus follows: to the first field as the form
 * opens, back to the button as it closes.
 *
 * An account without a password, created with Google, gets the state « Compte Google » of the
 * decision on #148: « Choisir un mot de passe » opens a form without the current password, and
 * once saved, the card closes on "Mot de passe enregistré à l’instant." as the card of an account
 * with a password.
 */
export function PasswordCard({
  passwordChangedAt,
  hasPassword = true,
  now = new Date(),
}: PasswordCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const [lastSave, setLastSave] = useState<PasswordSave>();
  const age = formatPasswordAge({ changedAt: passwordChangedAt, now });
  const ageInfo = age === undefined ? undefined : `${PROFILE_TEXTS.passwordAgeStart} ${age}.`;
  const { needsCurrentPassword, info, editLabel } = getPasswordCardContent({
    hasPassword,
    lastSave,
    ageInfo,
  });

  /** Opens the form of a new password. */
  function open() {
    setIsOpen(true);
    setWasOpened(true);
  }

  /** Closes the form once the password is saved, on the line that tells it. */
  function closeSaved() {
    setIsOpen(false);
    setLastSave(needsCurrentPassword ? 'changed' : 'chosen');
  }

  return (
    <Card title={PROFILE_TEXTS.passwordTitle}>
      {isOpen ? (
        <PasswordForm
          key={needsCurrentPassword ? 'change' : 'choice'}
          needsCurrentPassword={needsCurrentPassword}
          onChanged={closeSaved}
          onCancel={() => {
            setIsOpen(false);
          }}
        />
      ) : (
        <PasswordSummary info={info} editLabel={editLabel} onEdit={open} focusOnMount={wasOpened} />
      )}
    </Card>
  );
}
