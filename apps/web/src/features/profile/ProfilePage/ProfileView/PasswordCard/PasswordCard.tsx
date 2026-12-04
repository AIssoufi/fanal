import { Card } from '@fanal/ui';
import { useState } from 'react';

import { PROFILE_TEXTS } from '../../../constants/texts';
import { formatPasswordAge } from '../../../utils/dates';
import { PasswordForm } from './PasswordForm/PasswordForm';
import { PasswordSummary } from './PasswordSummary/PasswordSummary';

/** Props of {@link PasswordCard}. */
export interface PasswordCardProps {
  /** When the password last changed, in ISO 8601. Without it, the card does not tell it. */
  passwordChangedAt?: string;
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
 * "Mot de passe mis à jour à l’instant.". The focus follows: to the current password as the form
 * opens, back to "Modifier le mot de passe" as it closes.
 */
export function PasswordCard({ passwordChangedAt, now = new Date() }: PasswordCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const [isJustChanged, setIsJustChanged] = useState(false);
  const age = formatPasswordAge({ changedAt: passwordChangedAt, now });
  const ageInfo = age === undefined ? undefined : `${PROFILE_TEXTS.passwordAgeStart} ${age}.`;

  /** Opens the form of a new password. */
  function open() {
    setIsOpen(true);
    setWasOpened(true);
  }

  /** Closes the form once the password changed, on the line that tells it. */
  function closeChanged() {
    setIsOpen(false);
    setIsJustChanged(true);
  }

  return (
    <Card title={PROFILE_TEXTS.passwordTitle}>
      {isOpen ? (
        <PasswordForm
          onChanged={closeChanged}
          onCancel={() => {
            setIsOpen(false);
          }}
        />
      ) : (
        <PasswordSummary
          info={isJustChanged ? PROFILE_TEXTS.passwordJustChanged : ageInfo}
          onEdit={open}
          focusOnMount={wasOpened}
        />
      )}
    </Card>
  );
}
