import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProfileHeader } from './ProfileHeader';

describe('ProfileHeader', () => {
  it('renders "Compte" and the title without any prop', () => {
    const { container } = render(<ProfileHeader />);

    expect(screen.getByText('Compte')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument();
    expect(container.querySelector('header')?.children).toHaveLength(1);
  });

  it('shows the actions on the right of the title', () => {
    render(
      <ProfileHeader
        actions={
          <button type="submit" form="profile-information">
            Enregistrer
          </button>
        }
      />,
    );

    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeInTheDocument();
  });
});
