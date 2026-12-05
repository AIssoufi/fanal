import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { ProfileLink } from './ProfileLink';

describe('ProfileLink', () => {
  it('leads to the profile with the initials, the name and the line of the user', async () => {
    const { container } = await renderWithRouter({
      ui: <ProfileLink userName="Camille Roux" meta="Maison Lumen · Administrateur" />,
    });

    const link = screen.getByRole('link', { name: 'Camille Roux Maison Lumen · Administrateur' });
    expect(link).toHaveAttribute('href', '/profil');
    expect(link).toHaveTextContent('CR');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([undefined, '', '  '])('leaves the line out for %j', async (meta) => {
    await renderWithRouter({ ui: <ProfileLink userName=" Camille Roux " meta={meta} /> });

    expect(screen.getByRole('link', { name: 'Camille Roux' }).textContent).toBe('CRCamille Roux');
  });

  it.each([undefined, '', '   '])('renders nothing for the name %j', async (userName) => {
    await renderWithRouter({ ui: <ProfileLink userName={userName} meta="Maison Lumen" /> });

    expect(screen.queryByRole('link')).toBeNull();
  });
});
