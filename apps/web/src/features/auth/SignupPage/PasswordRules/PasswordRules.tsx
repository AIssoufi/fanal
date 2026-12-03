import { Icon } from '@fanal/ui';

import type { PasswordCheck } from '../../types';
import * as styles from './PasswordRules.css';

/** Props of {@link PasswordRules}. */
export interface PasswordRulesProps {
  /** Id of the list, which the password input points to with `aria-describedby`. */
  id?: string;
  /** Rules to list, met or not. Nothing renders without any. */
  checks?: readonly PasswordCheck[];
}

/**
 * Checklist of the password rules under the field of the Signup mockup: "8 caractères minimum",
 * "un chiffre", "une majuscule", each ticked in green as soon as the password meets it.
 */
export function PasswordRules({ id, checks = [] }: PasswordRulesProps) {
  if (checks.length === 0) {
    return null;
  }

  return (
    <ul id={id} className={styles.list}>
      {checks.map(({ rule, label, isMet }) => (
        <li key={rule} className={styles.rule({ isMet })}>
          <span aria-hidden="true" className={styles.mark({ isMet })}>
            {isMet && <Icon name="check" className={styles.tick} />}
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}
