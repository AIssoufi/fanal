import { Button, TextField } from '@fanal/ui';

import { FormAlert } from '../../../../../auth/FormAlert/FormAlert';
import { PROFILE_TEXTS } from '../../../../constants/texts';
import { usePasswordChangeForm } from './hooks/usePasswordChangeForm/usePasswordChangeForm';
import * as styles from './PasswordForm.css';

/** Props of {@link PasswordForm}. */
export interface PasswordFormProps {
  /** Called once the API changed the password, to close the form. */
  onChanged?: () => unknown;
  /** Closes the form without sending it. Without it, "Annuler" does nothing. */
  onCancel?: () => unknown;
}

/**
 * Open state of the "Mot de passe" card of the Profile mockup: the current password, the new one
 * with the rules in its hint, then "Mettre à jour" and "Annuler". It takes the focus on the
 * current password as it opens; the errors show under their field, or under the buttons.
 */
export function PasswordForm({ onChanged, onCancel }: PasswordFormProps) {
  const { form, formError, submit } = usePasswordChangeForm({ onChanged });
  const { errors, isSubmitting } = form.formState;

  return (
    <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
      <TextField
        {...form.register('currentPassword')}
        label={PROFILE_TEXTS.currentPasswordLabel}
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
      />
      <TextField
        {...form.register('newPassword')}
        label={PROFILE_TEXTS.newPasswordLabel}
        type="password"
        autoComplete="new-password"
        hint={PROFILE_TEXTS.newPasswordHint}
        error={errors.newPassword?.message}
      />
      <div className={styles.buttons}>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {PROFILE_TEXTS.updatePassword}
        </Button>
        <Button onClick={() => void onCancel?.()}>{PROFILE_TEXTS.cancel}</Button>
      </div>
      <FormAlert>{formError}</FormAlert>
    </form>
  );
}
