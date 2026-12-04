import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { requestPasswordReset } from '../../../../api/auth';
import { DEMO_ACCOUNT } from '../../../../mocks/auth/constants';
import { renderWithRouter } from '../../../../test/router';
import { PasswordResetSteps } from './PasswordResetSteps';

describe('PasswordResetSteps', () => {
  it('starts on the request of a link without props, with the way back', async () => {
    await renderWithRouter({ ui: <PasswordResetSteps /> });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Mot de passe oublié' }),
    ).not.toHaveFocus();
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
  });

  it('starts on the new password with a token', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });

    await renderWithRouter({ ui: <PasswordResetSteps token="mock-reset-1" /> });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Nouveau mot de passe' }),
    ).not.toHaveFocus();
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toBeInTheDocument();
  });

  it('goes back to the request when the link no longer works', async () => {
    await renderWithRouter({ ui: <PasswordResetSteps token="mock-reset-9" /> });

    expect(await screen.findByRole('heading', { name: 'Mot de passe oublié' })).toHaveFocus();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
