import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { MenuLink } from './MenuLink';

describe('MenuLink', () => {
  it('leads to the menu, named « Menu et profil », with the initials of the user', async () => {
    const { container } = await renderWithRouter({ ui: <MenuLink name="Camille Roux" /> });

    const link = screen.getByRole('link', { name: 'Menu et profil' });
    expect(link).toHaveAttribute('href', '/menu');
    expect(link).toHaveTextContent('CR');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps its name without a user name, and takes the class it is given', async () => {
    await renderWithRouter({ ui: <MenuLink className="phone" /> });

    const link = screen.getByRole('link', { name: 'Menu et profil' });
    expect(link).toHaveClass('phone');
    expect(link).toHaveTextContent('');
  });
});
