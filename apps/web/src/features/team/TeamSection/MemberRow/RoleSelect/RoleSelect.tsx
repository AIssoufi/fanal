import { fieldControlClass, Icon, Spinner } from '@fanal/ui';
import { useId } from 'react';

import type { Role } from '../../../../../api/types';
import { ROLE_LABELS, ROLES } from '../../../../../constants/roles';
import { visuallyHiddenFromTablet } from '../../../../../styles/visibility.css';
import { isRole } from '../../../../../utils/roles';
import { ADMIN_ROLE } from '../../../constants/roles';
import { INVITE_TEXTS } from '../../../constants/texts';
import * as styles from './RoleSelect.css';

/** Props of {@link RoleSelect}. */
export interface RoleSelectProps {
  /**
   * Label of the menu, « Rôle de Hugo Martin »: visible above it on a phone, read by screen readers
   * only from a tablet, as the TeamRoles and MobileTeamRoles mockups show it.
   *
   * @default 'Rôle'
   */
  label?: string;
  /** Role that the menu shows. An unknown one shows the first role, « Administrateur ». */
  value?: unknown;
  /**
   * Whether the change is on its way: the menu waits, greyed, with a turning mark in place of its
   * arrow, and takes no other choice until the API answers.
   *
   * @default false
   */
  isSaving?: boolean;
  /** Called with the role chosen in the menu. */
  onChange?: (role: Role) => void;
  /** Class added to the frame of the menu, to place it. */
  className?: string;
}

/**
 * Role menu of a member, from the TeamRoles mockup: a native menu styled as a field, with
 * « Administrateur », « Rédacteur » and « Lecteur », so that the keyboard and the screen readers of
 * each system handle it. While a change waits, it stays focusable (`aria-disabled` rather than
 * `disabled`, as the loading buttons of the kit) but refuses another choice.
 */
export function RoleSelect({
  label = INVITE_TEXTS.role,
  value,
  isSaving = false,
  onChange,
  className,
}: RoleSelectProps) {
  const id = useId();
  const selected: Role = isRole(value) ? value : ADMIN_ROLE;

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={`${styles.label} ${visuallyHiddenFromTablet}`}>
        {label}
      </label>
      <div className={styles.control}>
        <select
          id={id}
          value={selected}
          aria-disabled={isSaving || undefined}
          aria-busy={isSaving || undefined}
          className={`${fieldControlClass} ${styles.select}`}
          onChange={(event) => {
            const role = event.target.value;
            const canChange = !isSaving && isRole(role);
            if (canChange) {
              onChange?.(role);
            }
          }}
        >
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
        <span className={styles.mark} aria-hidden="true">
          {isSaving ? <Spinner /> : <Icon name="chevronDown" className={styles.arrow} />}
        </span>
      </div>
    </div>
  );
}
