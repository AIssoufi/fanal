import { TextField } from '@fanal/ui';
import { type RefObject, type SyntheticEvent, useId, useRef } from 'react';

import type { Role } from '../../../../../api/types';
import { CheckboxField } from '../../../../../components/CheckboxField/CheckboxField';
import { ROLE_LABELS, ROLES } from '../../../../../constants/roles';
import { INVITE_TEXTS, ROLE_DESCRIPTIONS } from '../../../constants/texts';
import { isReviewedRole } from '../../../utils/labels';
import * as styles from './InviteFields.css';
import { RoleOption } from './RoleOption/RoleOption';

/** Props of {@link InviteFields}. */
export interface InviteFieldsProps {
  /** Id of the form, which the send button of the dialog names with its `form` attribute. */
  id?: string;
  /** Address as typed. */
  email?: string;
  /** Called with the address as the user types it. */
  onEmailChange?: (email: string) => void;
  /** Message under the address, which marks it invalid. */
  emailError?: string;
  /**
   * Role picked.
   *
   * @default 'editor'
   */
  role?: Role;
  /** Called with the role the user picks. */
  onRoleChange?: (role: Role) => void;
  /**
   * Whether the review box of an editor is ticked.
   *
   * @default false
   */
  requiresReview?: boolean;
  /** Called when the user ticks or unticks the review box. */
  onReviewChange?: (requiresReview: boolean) => void;
  /** Message of a failure to try again, above the buttons of the dialog. */
  failure?: string;
  /**
   * Called when the user sends the form, with Enter or the send button of the dialog.
   *
   * @returns Whether the invitation left: `false` puts the focus back on the address.
   */
  onSubmit?: () => boolean;
  /**
   * Ref of the address field, through which the dialog focuses it when the form shows. The fields
   * keep a ref of their own without it.
   */
  emailRef?: RefObject<HTMLInputElement | null>;
}

/**
 * Form of the "Inviter un membre" dialog of the InviteMember mockup: the address, the role among
 * three cards, and "Faire valider ses publications avant envoi" for an editor only. The send
 * button sits in the footer of the dialog and sends this form through its id.
 */
export function InviteFields({
  id,
  email = '',
  onEmailChange,
  emailError,
  role = 'editor',
  onRoleChange,
  requiresReview = false,
  onReviewChange,
  failure,
  onSubmit,
  emailRef,
}: InviteFieldsProps) {
  const ownEmailRef = useRef<HTMLInputElement>(null);
  const emailInputRef = emailRef ?? ownEmailRef;
  const groupName = useId();

  function handleSubmit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>): void {
    event.preventDefault();
    const hasLeft = onSubmit?.() ?? false;
    if (!hasLeft) {
      emailInputRef.current?.focus();
    }
  }

  return (
    <form id={id} className={styles.form} noValidate onSubmit={handleSubmit}>
      <TextField
        ref={emailInputRef}
        label={INVITE_TEXTS.email}
        type="email"
        autoComplete="off"
        placeholder={INVITE_TEXTS.emailPlaceholder}
        value={email}
        error={emailError}
        onChange={(event) => onEmailChange?.(event.target.value)}
      />
      <fieldset className={styles.roles}>
        <legend className={styles.legend}>{INVITE_TEXTS.role}</legend>
        {ROLES.map((option) => (
          <RoleOption
            key={option}
            name={groupName}
            value={option}
            label={ROLE_LABELS[option]}
            description={ROLE_DESCRIPTIONS[option]}
            checked={role === option}
            onSelect={() => onRoleChange?.(option)}
          />
        ))}
      </fieldset>
      {isReviewedRole(role) && (
        <CheckboxField
          checked={requiresReview}
          onChange={(event) => onReviewChange?.(event.target.checked)}
        >
          {INVITE_TEXTS.review}
        </CheckboxField>
      )}
      {failure && (
        <p role="alert" className={styles.failure}>
          {failure}
        </p>
      )}
    </form>
  );
}
