import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../../../test/router';
import { GoogleIdentityBox } from './GoogleIdentityBox';

describe('GoogleIdentityBox', () => {
  it('shows the name and the address that Google gave', async () => {
    await renderWithRouter({
      ui: <GoogleIdentityBox name="Jade Morel" email="jade.morel@gmail.com" />,
    });

    expect(screen.getByText('Jade Morel')).toBeInTheDocument();
    expect(screen.getByText('jade.morel@gmail.com')).toBeInTheDocument();
  });

  it('leads back to the sign-in page to change the account', async () => {
    await renderWithRouter({ ui: <GoogleIdentityBox email="jade.morel@gmail.com" /> });

    expect(screen.getByRole('link', { name: 'Changer de compte' })).toHaveAttribute(
      'href',
      '/connexion',
    );
  });

  it.each([null, undefined, ''])('shows the address alone with the name %j', async (name) => {
    const { container } = await renderWithRouter({
      ui: <GoogleIdentityBox name={name} email="jade.morel@gmail.com" />,
    });

    expect(container.querySelectorAll('p')).toHaveLength(1);
    expect(screen.getByText('jade.morel@gmail.com')).toBeInTheDocument();
  });

  it('renders without any prop', async () => {
    await renderWithRouter({ ui: <GoogleIdentityBox /> });

    expect(screen.getByRole('link', { name: 'Changer de compte' })).toBeInTheDocument();
  });
});
