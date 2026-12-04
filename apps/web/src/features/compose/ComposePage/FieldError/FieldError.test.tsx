import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FieldError } from './FieldError';

describe('FieldError', () => {
  it('renders nothing without props', () => {
    const { container } = render(<FieldError />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing for a blank message', () => {
    const { container } = render(<FieldError id="erreur" message="  " />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the message under its id', () => {
    render(<FieldError id="erreur" message="Choisissez au moins un compte." />);

    expect(screen.getByText('Choisissez au moins un compte.')).toHaveAttribute('id', 'erreur');
  });
});
