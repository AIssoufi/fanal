import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { StepHeading } from './StepHeading';

describe('StepHeading', () => {
  it('shows the title of the page and its text, without violation', async () => {
    const { container } = render(
      <StepHeading
        title="Nouveau mot de passe"
        description="Pour le compte camille@maisonlumen.fr"
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Nouveau mot de passe' })).toBeVisible();
    expect(screen.getByText('Pour le compte camille@maisonlumen.fr')).toBeVisible();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves the focus alone by default', () => {
    render(<StepHeading title="Mot de passe oublié" />);

    expect(screen.getByRole('heading')).not.toHaveFocus();
  });

  it('focuses the title when asked', () => {
    render(<StepHeading title="Mot de passe oublié" autoFocus />);

    expect(screen.getByRole('heading')).toHaveFocus();
  });

  it.each([undefined, null, ''])('renders no text for the description %j', (description) => {
    const { container } = render(<StepHeading title="Titre" description={description} />);

    expect(container.querySelector('p')).toBeNull();
  });

  it('renders an empty heading without props', () => {
    render(<StepHeading />);

    expect(screen.getByRole('heading', { level: 1 })).toBeEmptyDOMElement();
  });
});
