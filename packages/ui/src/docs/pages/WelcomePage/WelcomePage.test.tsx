import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { KIT_VERSION } from './sources';
import { WelcomePage } from './WelcomePage';

/** Start of a semantic version, such as `0.2.0` or `1.0.0-rc.1`. */
const SEMVER_START = /^\d+\.\d+\.\d+/;

describe('WelcomePage', () => {
  it('reads the version of the kit as a semantic version, so the foot always shows one', () => {
    expect(KIT_VERSION).toMatch(SEMVER_START);
  });

  it('lays out the sections of the SbWelcome mockup, with the components of the kit', async () => {
    const { container } = render(<WelcomePage builtAt="2026-12-06T10:00:00Z" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Fanal UI' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent),
    ).toEqual(['Commencer', 'Fondations', 'Composants', 'Principes']);
    expect(screen.getByText('19 composants, rangés par usage.')).toBeInTheDocument();
    expect(screen.getByText('19 composants')).toBeInTheDocument();
    expect(
      screen.getByText(`Fanal UI ${KIT_VERSION} · Mis à jour le 6 décembre 2026`),
    ).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('groups the components in the order of the sidebar, each card opening its first one', () => {
    render(<WelcomePage />);

    const groups = screen.getByRole('heading', { level: 2, name: 'Composants' }).closest('section');
    expect(groups).not.toBeNull();
    const links = within(groups ?? document.body).getAllByRole('link');
    expect(links.map(({ textContent }) => textContent)).toEqual([
      'Actions3Button, IconButton, SegmentedControl',
      'Formulaires5Field, TextField, TextArea, CharCounter, CharMeter',
      'Retours5Banner, Callout, Toast, Spinner, Dialog',
      'Données5Card, StatusPill, NetworkBadge, AccountChip, CalendarEvent',
      'Navigation1NavItem',
    ]);
    expect(screen.getByRole('link', { name: 'Parcourir les composants' })).toHaveAttribute(
      'href',
      './?path=/story/composants-actions-button',
    );
  });

  it('leaves the date out of the foot out of a build of the Storybook', () => {
    const { container } = render(<WelcomePage />);

    expect(container.querySelector('footer > span')?.textContent).toBe(`Fanal UI ${KIT_VERSION}`);
  });

  it('renders without components, version or app', () => {
    const { container } = render(
      <WelcomePage storyTitles={[]} version="" appUrl="" builtAt={null} order={[]} />,
    );

    expect(screen.getByText('0 composant, rangés par usage.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ouvrir l’application' })).toBeNull();
    expect(container.querySelector('footer > span')).toHaveTextContent(/^Fanal UI$/);
  });
});
