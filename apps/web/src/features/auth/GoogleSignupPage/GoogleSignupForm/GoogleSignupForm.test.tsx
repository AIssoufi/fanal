import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { renderWithRouter } from '../../../../test/router';
import { GoogleSignupForm } from './GoogleSignupForm';

/** Route of the step of the sign-up with Google. */
const ROUTE = apiUrl('/auth/google/signup');

/** Google account with a name. */
const NAMED = { email: 'jade.morel@gmail.com', name: 'Jade Morel' };

/** Label of the field of the brand. */
const BRAND = 'Nom de votre marque ou entreprise';

/** Parameters of {@link answerProblem}. */
interface AnswerProblemParams {
  /** HTTP status. */
  status: number;
  /** Code of the problem of Fanal. */
  code: string;
  /** Refused values of a 422. */
  errors?: { field: string; code: string }[];
}

/**
 * Answers the step with a problem of Fanal, to retry in a minute.
 *
 * @param params The status, the code and the refused values of the problem.
 */
function answerProblem({ status, code, errors }: AnswerProblemParams) {
  server.use(
    http.post(ROUTE, () =>
      HttpResponse.json(
        { type: `https://fanal.issoufi.fr/problems/${code}`, status, errors },
        { status, headers: { 'Retry-After': '60' } },
      ),
    ),
  );
}

/**
 * Types a brand, ticks the terms and sends the form.
 *
 * @param user User of the test.
 */
async function sendForm(user: UserEvent) {
  await user.type(screen.getByLabelText(BRAND), 'Atelier Morel');
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

describe('GoogleSignupForm', () => {
  it('renders without any prop, asking the name', async () => {
    await renderWithRouter({ ui: <GoogleSignupForm /> });

    expect(screen.getByLabelText('Prénom et nom')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer mon compte' })).toBeDisabled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([null, ''])('asks the name when Google gave %j', async (name) => {
    await renderWithRouter({ ui: <GoogleSignupForm account={{ ...NAMED, name }} /> });

    expect(screen.getByLabelText('Prénom et nom')).toHaveAttribute('autocomplete', 'name');
  });

  it('shows the Google account and leaves the name out when Google gave it', async () => {
    await renderWithRouter({ ui: <GoogleSignupForm account={NAMED} /> });

    expect(screen.getByText('Jade Morel')).toBeInTheDocument();
    expect(screen.getByText('jade.morel@gmail.com')).toBeInTheDocument();
    expect(screen.queryByLabelText('Prénom et nom')).toBeNull();
    expect(screen.getByLabelText(BRAND)).toHaveAttribute('autocomplete', 'organization');
  });

  it('calls onSignedUp once the account is created', async () => {
    const user = userEvent.setup();
    const onSignedUp = vi.fn();
    await renderWithRouter({ ui: <GoogleSignupForm account={NAMED} onSignedUp={onSignedUp} /> });

    await sendForm(user);

    await waitFor(() => {
      expect(onSignedUp).toHaveBeenCalledOnce();
    });
  });

  it('replaces the form when an account took the address meanwhile', async () => {
    answerProblem({ status: 409, code: 'email-taken' });
    const user = userEvent.setup();
    await renderWithRouter({ ui: <GoogleSignupForm account={NAMED} /> });

    await sendForm(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Un compte Fanal utilise déjà cette adresse. Connectez-vous avec Google pour l’ouvrir.',
    );
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toBeInTheDocument();
    expect(screen.queryByLabelText(BRAND)).toBeNull();
  });

  it('keeps the form above a 429, with the wait', async () => {
    answerProblem({ status: 429, code: 'too-many-attempts' });
    const user = userEvent.setup();
    await renderWithRouter({ ui: <GoogleSignupForm account={NAMED} /> });

    await sendForm(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop de tentatives. Réessayez dans 1 minute.',
    );
    expect(screen.getByLabelText(BRAND)).toHaveValue('Atelier Morel');
  });

  it('marks the brand that the API refused under its field', async () => {
    answerProblem({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'workspace_name', code: 'string_too_long' }],
    });
    const user = userEvent.setup();
    await renderWithRouter({ ui: <GoogleSignupForm account={NAMED} /> });

    await sendForm(user);

    await waitFor(() => {
      expect(screen.getByLabelText(BRAND)).toHaveAttribute('aria-invalid', 'true');
    });
    expect(screen.getByLabelText(BRAND)).toHaveAccessibleDescription(
      /Raccourcissez le nom de votre marque\u00a0: 120 caractères au plus\./,
    );
  });

  it('tells terms refused by the API under the button', async () => {
    answerProblem({
      status: 422,
      code: 'invalid-request',
      errors: [{ field: 'accept_terms', code: 'terms_not_accepted' }],
    });
    const user = userEvent.setup();
    await renderWithRouter({ ui: <GoogleSignupForm account={NAMED} /> });

    await sendForm(user);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Créer mon compte' })).toHaveAccessibleDescription(
        'Acceptez les conditions pour continuer.',
      );
    });
  });
});
