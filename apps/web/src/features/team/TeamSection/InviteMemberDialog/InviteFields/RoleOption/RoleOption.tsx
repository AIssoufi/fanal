import { useId } from 'react';

import * as styles from './RoleOption.css';

/** Props of {@link RoleOption}. */
export interface RoleOptionProps {
  /** Name of the role, such as "Rédacteur", which names the radio button. */
  label?: string;
  /** What the role allows, read after its name. */
  description?: string;
  /** Name of the group of radio buttons, shared by the roles of one form. */
  name?: string;
  /** Value of the radio button, such as `editor`. */
  value?: string;
  /**
   * Whether the role is the one picked: its card then takes the accent border.
   *
   * @default false
   */
  checked?: boolean;
  /** Called when the user picks the role. */
  onSelect?: () => void;
}

/**
 * Card of a role in the "Rôle" group of the InviteMember mockup: a radio button, the name of the
 * role and what it allows, the whole card clickable. The radio button is named by the role and
 * described by the text under it.
 */
export function RoleOption({
  label = '',
  description,
  name,
  value,
  checked = false,
  onSelect,
}: RoleOptionProps) {
  const labelId = useId();
  const descriptionId = useId();
  const hasDescription = description !== undefined && description !== '';

  return (
    <label className={styles.option({ checked })}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect?.()}
        aria-labelledby={labelId}
        aria-describedby={hasDescription ? descriptionId : undefined}
        className={styles.radio}
      />
      <span className={styles.text}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {hasDescription && (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
