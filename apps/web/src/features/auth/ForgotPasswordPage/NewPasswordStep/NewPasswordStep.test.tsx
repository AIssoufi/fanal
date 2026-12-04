import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { requestPasswordReset } from '../../../../api/auth';
import { DEMO_ACCOUNT } from '../../../../mocks/auth/constants';
import { renderWithRouter } from '../../../../test/router';
import { NewPasswordStep } from './NewPasswordStep';
import * as styles from './NewPasswordStep.css';

/** Line of the password rules under the new password. */
const RULE = '8 caractères minimum, dont un chiffre et une majuscule';

describe('NewPasswordStep', () => {
  it('names the account of the link once the API told it', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });

    await renderWithRouter({ ui: <NewPasswordStep token="mock-reset-1" /> });

    expect(screen.getByRole('heading', { level: 1, name: 'Nouveau mot de passe' })).toBeVisible();
    expect(await screen.findByText('Pour le compte camille@maisonlumen.fr')).toBeVisible();
  });

  it('colors the line of the rules as the user types', async () => {
    const user = userEvent.setup();
    await renderWithRouter({ ui: <NewPasswordStep token="mock-reset-1" /> });
    const field = screen.getByLabelText('Nouveau mot de passe');
    expect(screen.getByText(RULE)).toHaveClass(styles.rule({ state: 'empty' }));
    expect(field).toHaveAccessibleDescription(RULE);

    await user.type(field, 'phare');
    expect(screen.getByText(RULE)).toHaveClass(styles.rule({ state: 'unmet' }));

    await user.clear(field);
    await user.type(field, 'Phare2027');
    expect(screen.getByText(RULE)).toHaveClass(styles.rule({ state: 'met' }));
  });

  it('calls onInvalidLink as soon as the API refuses the link', async () => {
    const onInvalidLink = vi.fn();

    await renderWithRouter({
      ui: <NewPasswordStep token="mock-reset-9" onInvalidLink={onInvalidLink} />,
    });

    await vi.waitFor(() => {
      expect(onInvalidLink).toHaveBeenCalledOnce();
    });
  });

  it('calls onReset once the password is saved', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    const user = userEvent.setup();
    const onReset = vi.fn();
    await renderWithRouter({ ui: <NewPasswordStep token="mock-reset-1" onReset={onReset} /> });

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027');
    await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'Phare2027');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    await vi.waitFor(() => {
      expect(onReset).toHaveBeenCalledOnce();
    });
  });

  it('renders without props, and refuses the missing link without a crash', async () => {
    await renderWithRouter({ ui: <NewPasswordStep /> });

    expect(screen.getByRole('heading', { name: 'Nouveau mot de passe' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeDisabled();
  });
});
