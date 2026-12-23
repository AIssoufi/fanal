import { Button, Dialog, isNetwork, NetworkBadge, TextArea, TextField } from '@fanal/ui';
import { Controller } from 'react-hook-form';

import type { AccountResponse } from '../../../api/types';
import { CheckboxField } from '../../../components/CheckboxField/CheckboxField';
import { PAGES } from '../../../router/constants';
import { FormAlert } from '../../auth/FormAlert/FormAlert';
import { ACCOUNT_SETTINGS_FORM_ID } from '../constants/settings';
import { ACCOUNT_SETTINGS_TEXTS } from '../constants/texts';
import { useAccountSettingsForm } from '../hooks/useAccountSettingsForm/useAccountSettingsForm';
import { useDisconnectAccount } from '../hooks/useDisconnectAccount/useDisconnectAccount';
import { formatNameHint, formatSettingsMeta } from '../utils/settings';
import * as styles from './AccountSettingsDialog.css';
import { DisconnectZone } from './DisconnectZone/DisconnectZone';
import { SlotsField } from './SlotsField/SlotsField';

/** Width of the dialog, 640 px as in the mockup. */
const DIALOG_SIZE = 'lg';

/** Lines of the signature, two as in the mockup. */
const SIGNATURE_ROWS = 2;

/** Props of {@link AccountSettingsDialog}. */
export interface AccountSettingsDialogProps {
  /**
   * Whether the dialog is open. The caller closes it in `onClose`.
   *
   * @default false
   */
  open?: boolean;
  /**
   * Account whose settings the dialog changes. Its values fill the form once, when the dialog
   * mounts: give the dialog a `key` per account. Nothing can be saved without it.
   */
  account?: AccountResponse;
  /**
   * Called to close the dialog: « Fermer », the close button or Escape, and a change that the demo
   * refuses, whose toast shows on the page.
   */
  onClose?: () => void;
  /**
   * Called once the account is disconnected, to leave its settings: it is out of the list of the
   * accounts already.
   */
  onDisconnected?: () => void;
}

/**
 * Dialog of the AccountSettings mockup, from « Paramètres » on the card of an account: the badge
 * of its network beside « Paramètres du compte », then its name in Fanal, its usual slots, its
 * signature and the review of the posts of the editors on it. « Enregistrer » sends them; once
 * saved, « Modifications enregistrées » shows at the bottom until a value changes again. The box
 * « Déconnecter ce compte » ends the dialog: it asks for a confirmation, then disconnects the
 * account. Nothing saves while it disconnects, and nothing disconnects while the settings save.
 */
export function AccountSettingsDialog({
  open = false,
  account,
  onClose,
  onDisconnected,
}: AccountSettingsDialogProps) {
  const { form, isSaved, isSaving, formError, submit } = useAccountSettingsForm({
    account,
    onLocked: onClose,
  });
  const disconnection = useDisconnectAccount({ account, onDisconnected, onLocked: onClose });
  const { errors } = form.formState;

  const actions = (
    <>
      <span role="status" className={styles.saved}>
        {isSaved ? ACCOUNT_SETTINGS_TEXTS.saved : ''}
      </span>
      <Button onClick={onClose}>{ACCOUNT_SETTINGS_TEXTS.close}</Button>
      <Button
        type="submit"
        form={ACCOUNT_SETTINGS_FORM_ID}
        variant="primary"
        disabled={isSaving || disconnection.isDisconnecting || !account}
      >
        {ACCOUNT_SETTINGS_TEXTS.save}
      </Button>
    </>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={PAGES.accountSettings.title}
      description={formatSettingsMeta(account)}
      icon={isNetwork(account?.network) ? <NetworkBadge network={account.network} /> : undefined}
      iconPosition="start"
      size={DIALOG_SIZE}
      actions={actions}
    >
      <div className={styles.content}>
        <form
          id={ACCOUNT_SETTINGS_FORM_ID}
          noValidate
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            void submit(event);
          }}
        >
          <TextField
            {...form.register('name')}
            label={ACCOUNT_SETTINGS_TEXTS.nameLabel}
            hint={formatNameHint(account?.network)}
            error={errors.name?.message}
          />
          <Controller
            control={form.control}
            name="slots"
            render={({ field }) => (
              <SlotsField slots={field.value} onChange={field.onChange} disabled={isSaving} />
            )}
          />
          <TextArea
            {...form.register('signature')}
            label={ACCOUNT_SETTINGS_TEXTS.signatureLabel}
            rows={SIGNATURE_ROWS}
            hint={ACCOUNT_SETTINGS_TEXTS.signatureHint}
            error={errors.signature?.message}
          />
          <CheckboxField {...form.register('requiresReview')}>
            {ACCOUNT_SETTINGS_TEXTS.review}
          </CheckboxField>
          <FormAlert>{formError}</FormAlert>
        </form>
        <DisconnectZone
          network={account?.network}
          scheduled={account?.scheduled}
          isDisconnecting={disconnection.isDisconnecting}
          error={disconnection.error}
          disabled={isSaving || !account}
          onDisconnect={() => {
            void disconnection.disconnect();
          }}
        />
      </div>
    </Dialog>
  );
}
