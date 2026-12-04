import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { CheckInboxStep } from './CheckInboxStep';

describe('CheckInboxStep', () => {
  it('names the address, and offers to send the link again, without violation', async () => {
    const { container } = await renderWithRouter({
      ui: <CheckInboxStep email="camille@maisonlumen.fr" />,
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Vérifiez votre boîte mail' }),
    ).not.toHaveFocus();
    expect(screen.getByText(/^Si un compte existe pour camille@maisonlumen\.fr, /)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Renvoyer le lien' })).toHaveAttribute(
      'type',
      'button',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('turns the button into "Lien renvoyé" once the link is sent again', async () => {
    const user = userEvent.setup();
    await renderWithRouter({ ui: <CheckInboxStep email="camille@maisonlumen.fr" autoFocus /> });
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Renvoyer le lien' }));

    expect(await screen.findByRole('button', { name: 'Lien renvoyé' })).toBeInTheDocument();
  });

  it('renders without props', async () => {
    await renderWithRouter({ ui: <CheckInboxStep /> });

    expect(screen.getByRole('heading', { name: 'Vérifiez votre boîte mail' })).toBeVisible();
  });
});
