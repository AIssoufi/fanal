import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { buttonRecipe } from '../../../../components/Button/Button.css';
import { findAxeViolations } from '../../../test/axe';
import { WelcomeHero } from './WelcomeHero';

describe('WelcomeHero', () => {
  it('presents the kit with the texts of the SbWelcome mockup', async () => {
    const { container } = render(
      <WelcomeHero
        version="0.1.0"
        componentCount={19}
        browseTitle="Composants/Actions/Button"
        appUrl="https://fanal.issoufi.fr"
      />,
    );

    expect(screen.getByText('Design system')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Fanal UI' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'v0.1.0',
      '19 composants',
      'Thème clair et sombre',
      'Vérifié par axe',
    ]);
    const browse = screen.getByRole('link', { name: 'Parcourir les composants' });
    expect(browse).toHaveAttribute('href', './?path=/story/composants-actions-button');
    expect(browse).toHaveClass(buttonRecipe.classNames.variants.variant.primary);
    expect(screen.getByRole('link', { name: 'Ouvrir l’application' })).toHaveAttribute(
      'href',
      'https://fanal.issoufi.fr',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows real components of the kit', () => {
    render(<WelcomeHero />);

    expect(screen.getByText('Programmée')).toBeInTheDocument();
    expect(screen.getByText('À valider')).toBeInTheDocument();
    expect(screen.getByText('Échec')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Titre de la publication' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Programmer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aperçu' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Publication programmée pour jeudi à 09 h 30.',
    );
  });

  it('leaves the version and the link to the app out without them', () => {
    render(<WelcomeHero />);

    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('0 composant');
    expect(screen.queryByRole('link', { name: 'Ouvrir l’application' })).toBeNull();
  });
});
