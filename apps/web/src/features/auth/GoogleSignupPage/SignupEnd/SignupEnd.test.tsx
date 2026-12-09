import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { calloutLink } from '../../../../styles/links.css';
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

  it('draws the way back in the color of the callout, as the SignupGoogle mockup', async () => {
    await renderWithRouter({ ui: <SignupEnd message="Votre connexion avec Google a expiré." /> });

    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toHaveClass(calloutLink);
  });

  it('renders nothing without props', async () => {
    await renderWithRouter({ ui: <SignupEnd /> });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([undefined, ''])('renders nothing with the message %j', async (message) => {
    await renderWithRouter({ ui: <SignupEnd message={message} /> });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
