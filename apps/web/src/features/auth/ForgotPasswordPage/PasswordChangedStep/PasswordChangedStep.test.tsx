import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { PasswordChangedStep } from './PasswordChangedStep';

describe('PasswordChangedStep', () => {
  it('tells the password changed, and leads to the sign-in, without violation', async () => {
    const { container } = await renderWithRouter({ ui: <PasswordChangedStep /> });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Mot de passe modifié' }),
    ).not.toHaveFocus();
    expect(screen.getByText(/Les autres appareils connectés ont été déconnectés\.$/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('focuses the title when asked', async () => {
    await renderWithRouter({ ui: <PasswordChangedStep autoFocus /> });

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
});
