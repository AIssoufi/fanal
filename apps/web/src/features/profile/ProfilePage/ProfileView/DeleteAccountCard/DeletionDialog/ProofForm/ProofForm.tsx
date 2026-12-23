import { Callout } from '@fanal/ui';
import { type Ref, type SubmitEvent, useId } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { GoogleButton } from '../../../../../../auth/GoogleButton/GoogleButton';
import { PasswordInput } from '../../../../../../auth/PasswordInput/PasswordInput';
import { DELETION_TEXTS } from '../../../../../constants/deletion';
import type { AccountDeletionFormValues, DeletionRefusal } from '../../../../../types';
import { formatPasswordlessProof } from '../../../../../utils/deletion';
import { ConfirmedAccount } from './ConfirmedAccount/ConfirmedAccount';
import * as styles from './ProofForm.css';

/** Props of {@link ProofForm}. */
export interface ProofFormProps {
  /** Id of the form, for the button that sends it from the foot of the dialog. */
  id: string;
  /** Name of the user. */
  name: string;
  /** Address of the account. */
  email: string;
  /** Whether the account has a password; one without proves itself with Google alone. */
  hasPassword: boolean;
  /** Form of the password. */
  form: UseFormReturn<AccountDeletionFormValues>;
  /**
   * Whether Google confirmed the identity, which then replaces the password and Google.
   *
   * @default false
   */
  isConfirmed?: boolean;
  /**
   * Whether the deletion is on its way: the field and Google no longer answer.
   *
   * @default false
   */
  isDeleting?: boolean;
  /**
   * Whether the proof with Google is starting.
   *
   * @default false
   */
  isStartingGoogle?: boolean;
  /** Refusal to show above the buttons of the dialog. */
  refusal?: DeletionRefusal;
  /** Sends the proof. */
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  /** Starts the proof with Google. */
  onConfirmWithGoogle: () => void;
  /** Ref of « Continuer avec Google », which takes the focus after a refusal of Google. */
  googleButtonRef?: Ref<HTMLButtonElement>;
  /** Ref of « Identité confirmée », which takes the focus back from Google. */
  confirmedRef?: Ref<HTMLParagraphElement>;
  /** Ref of the refusal, which comes into view when it shows. */
  refusalRef?: Ref<HTMLDivElement>;
}

/**
 * « Confirmez que c’est vous » of the DeleteAccount mockup: the password or Google, Google alone
 * for an account without a password, or the account that Google confirmed. The last refusal
 * shows under them; one of Google describes « Continuer avec Google », which takes the focus.
 */
export function ProofForm({
  id,
  name,
  email,
  hasPassword,
  form,
  isConfirmed = false,
  isDeleting = false,
  isStartingGoogle = false,
  refusal,
  onSubmit,
  onConfirmWithGoogle,
  googleButtonRef,
  confirmedRef,
  refusalRef,
}: ProofFormProps) {
  const titleId = useId();
  const refusalId = useId();
  const isRefusedByGoogle = refusal?.place === 'google';

  return (
    <form id={id} noValidate aria-labelledby={titleId} className={styles.form} onSubmit={onSubmit}>
      <h3 id={titleId} className={styles.title}>
        {DELETION_TEXTS.proofTitle}
      </h3>
      {isConfirmed ? (
        <ConfirmedAccount name={name} email={email} confirmedRef={confirmedRef} />
      ) : (
        <>
          {hasPassword ? (
            <>
              <PasswordInput
                autoComplete="current-password"
                readOnly={isDeleting}
                aria-disabled={isDeleting}
                error={form.formState.errors.password?.message}
                {...form.register('password')}
              />
              <div aria-hidden="true" className={styles.separator}>
                <span className={styles.line} />
                {DELETION_TEXTS.separator}
                <span className={styles.line} />
              </div>
            </>
          ) : (
            <p className={styles.text}>{formatPasswordlessProof(email)}</p>
          )}
          <GoogleButton
            ref={googleButtonRef}
            isStarting={isStartingGoogle}
            disabled={isDeleting}
            aria-describedby={isRefusedByGoogle ? refusalId : undefined}
            className={styles.googleButton}
            onClick={onConfirmWithGoogle}
          />
        </>
      )}
      {refusal !== undefined && (
        <div ref={refusalRef} id={refusalId} className={styles.refusal}>
          {refusal.isInline === true ? (
            <p role="alert" className={styles.inlineRefusal}>
              {refusal.message}
            </p>
          ) : (
            <Callout tone={refusal.tone} message={refusal.message} />
          )}
        </div>
      )}
    </form>
  );
}
