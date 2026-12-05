import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { SectionLink } from './SectionLink';

describe('SectionLink', () => {
  it('leads to its page, with its count in its name', async () => {
    const { container } = await renderWithRouter({
      ui: <SectionLink to="/brouillons" label="Brouillons" icon="edit" count={4} />,
    });

    expect(screen.getByRole('link', { name: 'Brouillons 4' })).toHaveAttribute(
      'href',
      '/brouillons',
    );
    expect(container.querySelector('svg')).not.toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows a badge, such as the accounts to reconnect', async () => {
    await renderWithRouter({
      ui: <SectionLink to="/comptes" label="Comptes et équipe" alert="1 alerte" />,
    });

    expect(screen.getByRole('link', { name: 'Comptes et équipe 1 alerte' })).toHaveAttribute(
      'href',
      '/comptes',
    );
  });

  it('shows a count of zero, and no icon without one', async () => {
    const { container } = await renderWithRouter({
      ui: <SectionLink to="/validation" label="Publications à valider" count={0} />,
    });

    expect(screen.getByRole('link', { name: 'Publications à valider 0' })).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeNull();
  });

  it.each([-1, 1.5, Number.NaN])('leaves out the count %d', async (count) => {
    await renderWithRouter({ ui: <SectionLink to="/profil" label="Réglages" count={count} /> });

    expect(screen.getByRole('link', { name: 'Réglages' })).toBeInTheDocument();
  });

  it.each(['', '  '])('leaves out the badge %j', async (alert) => {
    await renderWithRouter({ ui: <SectionLink to="/comptes" label="Comptes" alert={alert} /> });

    expect(screen.getByRole('link', { name: 'Comptes' }).textContent).toBe('Comptes');
  });

  it('renders nothing without props', async () => {
    await renderWithRouter({ ui: <SectionLink /> });

    expect(screen.queryByRole('link')).toBeNull();
  });

  it.each(['', '  '])('renders nothing for the text %j', async (label) => {
    await renderWithRouter({ ui: <SectionLink to="/profil" label={label} /> });

    expect(screen.queryByRole('link')).toBeNull();
  });
});
