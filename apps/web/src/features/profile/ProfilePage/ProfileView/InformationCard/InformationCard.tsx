import { Card, TextField } from '@fanal/ui';
import type { BaseSyntheticEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { Avatar } from '../../../../../components/Avatar/Avatar';
import { FormAlert } from '../../../../auth/FormAlert/FormAlert';
import { PROFILE_FORM_ID } from '../../../constants/forms';
import { PROFILE_TEXTS } from '../../../constants/texts';
import type { ProfileFormOutput } from '../../../schemas';
import type { ProfileFormValues, TimeZoneOption } from '../../../types';
import * as styles from './InformationCard.css';
import { TimeZoneField } from './TimeZoneField/TimeZoneField';

/** Props of {@link InformationCard}. */
export interface InformationCardProps {
  /**
   * Form of the card, from `useProfileForm`. Required: its fields have nothing to register on
   * without it, and the page that renders the card always holds one.
   */
  form: UseFormReturn<ProfileFormValues, unknown, ProfileFormOutput>;
  /** Name whose initials fill the circle, the saved one. The circle is left out without it. */
  avatarName?: string;
  /** Time zones of the menu, such as "Europe/Paris (UTC+1)". An empty menu without them. */
  timeZoneOptions?: readonly TimeZoneOption[];
  /** Error of the whole card, such as a lost network, under its fields. */
  formError?: string;
  /** Sends the card, from the "Enregistrer" button of the page or the Enter key. */
  onSubmit?: (event: BaseSyntheticEvent) => unknown;
}

/**
 * "Informations" card of the Profile mockup: the initials of the user, then the name, the address
 * and the time zone in a grid that wraps on a narrow screen. Its form has the id that the
 * "Enregistrer" button of the page header submits. "Langue" and "Changer la photo" are left out:
 * the app speaks French only and stores no photo (agreed with Adam, T08c).
 */
export function InformationCard({
  form,
  avatarName,
  timeZoneOptions = [],
  formError,
  onSubmit,
}: InformationCardProps) {
  const { errors } = form.formState;

  return (
    <Card title={PROFILE_TEXTS.informationTitle}>
      <Avatar name={avatarName} size="lg" />
      <form
        id={PROFILE_FORM_ID}
        noValidate
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit?.(event);
        }}
      >
        <div className={styles.fields}>
          <TextField
            {...form.register('name')}
            label={PROFILE_TEXTS.nameLabel}
            autoComplete="name"
            error={errors.name?.message}
          />
          <TextField
            {...form.register('email')}
            label={PROFILE_TEXTS.emailLabel}
            type="email"
            autoComplete="email"
            error={errors.email?.message}
          />
          <TimeZoneField
            {...form.register('timeZone')}
            options={timeZoneOptions}
            error={errors.timeZone?.message}
          />
        </div>
        <FormAlert>{formError}</FormAlert>
      </form>
    </Card>
  );
}
