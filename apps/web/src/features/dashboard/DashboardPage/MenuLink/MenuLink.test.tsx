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
    expect(link.textContent).toBe('CRMenu et profil');
    // An aria-label would hide the initials that the link shows (WCAG 2.5.3).
    expect(link).not.toHaveAttribute('aria-label');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps its name without a user name, and takes the class it is given', async () => {
    await renderWithRouter({ ui: <MenuLink className="phone" /> });

    const link = screen.getByRole('link', { name: 'Menu et profil' });
    expect(link).toHaveClass('phone');
    expect(link.textContent).toBe('Menu et profil');
  });
});
