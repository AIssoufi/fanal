import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { DemoAccessCard } from './DemoAccessCard';

/** What the visitor may do, from the DemoProfile mockup. */
const ACCESS =
  'Vous pouvez écrire, programmer et publier. Rien ne part vraiment sur les réseaux : Fanal ' +
  'simule chaque envoi et ses statistiques.';

describe('DemoAccessCard', () => {
  it('renders its title and its sentence without props', () => {
    render(<DemoAccessCard />);

    expect(screen.getByRole('heading', { name: 'Votre accès à la démo' })).toBeInTheDocument();
    expect(screen.getByText(ACCESS)).toBeInTheDocument();
    expect(screen.queryByText('Publie sans validation')).toBeNull();
  });

  it('shows the role of the visitor, who publishes without review, as in the mockup', async () => {
    const { container } = render(<DemoAccessCard role="editor" requiresReview={false} />);

    expect(screen.getByText('Rédacteur')).toBeInTheDocument();
    expect(screen.getByText('Publie sans validation')).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells a review when the posts of an editor need one', () => {
    render(<DemoAccessCard role="editor" requiresReview />);

    expect(screen.getByText('Validation requise avant publication')).toBeInTheDocument();
  });

  it('tells that a viewer reads the posts, without a review line', () => {
    render(<DemoAccessCard role="viewer" />);

    expect(screen.getByText('Lecteur')).toBeInTheDocument();
    expect(screen.getByText('Lit les publications, sans en créer')).toBeInTheDocument();
    expect(screen.queryByText('Publie sans validation')).toBeNull();
    expect(screen.queryByText('Validation requise avant publication')).toBeNull();
  });

  it('leaves the pill out for an unknown role', () => {
    render(<DemoAccessCard role="owner" />);

    expect(screen.queryByText('Rédacteur')).toBeNull();
    expect(screen.getByText(ACCESS)).toBeInTheDocument();
  });
});
