import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Field, type FieldProps } from './Field';
import * as styles from './Field.css';

const PASSWORD_HINT = '8 caractères minimum';
const PASSWORD_ERROR = 'Le mot de passe doit respecter les trois règles.';

describe('Field', () => {
  it('renders an empty frame when its props are missing', () => {
    const { container } = render(<Field {...({} as FieldProps)} />);

    expect(container.querySelector('label')).toBeEmptyDOMElement();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('ties the label and the hint to the control', () => {
    render(
      <Field label="Mot de passe" hint={PASSWORD_HINT}>
        {(controlProps) => <input {...controlProps} />}
      </Field>,
    );

    const control = screen.getByLabelText('Mot de passe');
    expect(control).toHaveAccessibleDescription(PASSWORD_HINT);
    expect(control).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText(PASSWORD_HINT)).toHaveClass(styles.hint);
  });

  it('shows the error in place of the hint and marks the control invalid', () => {
    render(
      <Field label="Mot de passe" hint={PASSWORD_HINT} error={PASSWORD_ERROR}>
        {(controlProps) => <input {...controlProps} />}
      </Field>,
    );

    const control = screen.getByLabelText('Mot de passe');
    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(control).toHaveAccessibleDescription(PASSWORD_ERROR);
    expect(screen.getByText(PASSWORD_ERROR)).toHaveClass(styles.error);
    expect(screen.queryByText(PASSWORD_HINT)).toBeNull();
  });

  it('describes nothing when there is neither hint nor error', () => {
    const { container } = render(
      <Field label="Mot de passe" error="  ">
        {(controlProps) => <input {...controlProps} />}
      </Field>,
    );

    expect(screen.getByLabelText('Mot de passe')).not.toHaveAttribute('aria-describedby');
    expect(container.querySelectorAll('span')).toHaveLength(0);
  });

  it('uses the id it is given and adds its class', () => {
    const { container } = render(
      <Field label="Mot de passe" id="su-pass" className="custom">
        {(controlProps) => <input {...controlProps} />}
      </Field>,
    );

    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('id', 'su-pass');
    expect(container.firstElementChild).toHaveClass('custom');
  });
});
