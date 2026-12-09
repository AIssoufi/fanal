import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../../../test/router';
import { SignupEnd } from './SignupEnd';

describe('SignupEnd', () => {
  it('tells the reason as an alert, with the way back to the sign-in', async () => {
    await renderWithRouter({ ui: <SignupEnd message="Votre connexion avec Google a expiré." /> });

    expect(screen.getByRole('alert')).toHaveTextContent('Votre connexion avec Google a expiré.');
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
  });

  it.each([undefined, ''])('renders nothing with the message %j', async (message) => {
    await renderWithRouter({ ui: <SignupEnd message={message} /> });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
