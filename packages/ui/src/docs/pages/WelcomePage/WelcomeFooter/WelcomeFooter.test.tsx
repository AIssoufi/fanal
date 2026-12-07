import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { FOOTER_LINKS } from '../constants';
import { WelcomeFooter } from './WelcomeFooter';

describe('WelcomeFooter', () => {
  it('shows the version, the update and the links of the SbWelcome mockup', async () => {
    const { container } = render(
      <WelcomeFooter version="0.1.0" updatedOn="6 décembre 2026" links={FOOTER_LINKS} />,
    );

    expect(screen.getByText('Fanal UI 0.1.0 · Mis à jour le 6 décembre 2026')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links.map(({ textContent }) => textContent)).toEqual([
      'Application',
      'Documentation de l’API',
      'Dépôt GitHub',
    ]);
    expect(links[2]).toHaveAttribute('href', 'https://github.com/AIssoufi/fanal');
    expect(links[2]).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('navigation', { name: 'Liens' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves the update out without a date', () => {
    render(<WelcomeFooter version="0.1.0" />);

    expect(screen.getByText('Fanal UI 0.1.0')).toBeInTheDocument();
  });

  it('keeps the name alone without props, and no links', () => {
    render(<WelcomeFooter />);

    expect(screen.getByText('Fanal UI')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
