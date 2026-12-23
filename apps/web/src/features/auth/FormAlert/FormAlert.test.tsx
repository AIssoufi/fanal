import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { FormAlert } from './FormAlert';
import * as styles from './FormAlert.css';

describe('FormAlert', () => {
  it('announces the error as an alert', async () => {
    const { container } = render(<FormAlert>Adresse e-mail ou mot de passe incorrect.</FormAlert>);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Adresse e-mail ou mot de passe incorrect.',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('hides its icon from assistive technologies', () => {
    render(<FormAlert>Erreur</FormAlert>);

    expect(screen.getByRole('alert').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the alert icon of the kit, with its stroke of 1.8', () => {
    render(<FormAlert>Erreur</FormAlert>);

    const icon = screen.getByRole('alert').querySelector('svg');
    expect(icon).toHaveAttribute('stroke-width', '1.8');
    expect(icon).toHaveAttribute('stroke', 'currentColor');
    expect(icon).toHaveClass(styles.icon);
  });

  it.each([undefined, null, ''])('renders nothing for %j', (message) => {
    const { container } = render(<FormAlert>{message}</FormAlert>);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without props', () => {
    const { container } = render(<FormAlert />);

    expect(container).toBeEmptyDOMElement();
  });
});
