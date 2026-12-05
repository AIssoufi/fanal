import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Callout } from './Callout';
import { calloutRecipe } from './Callout.css';
import type { CalloutTone } from './types';

/** Message of the failed demo of the DemoAccess mockup. */
const FAILED_MESSAGE = 'La démo ne répond pas pour le moment. Réessayez dans un instant.';

/** Message of the demo without data of the DemoAccess mockup. */
const UNAVAILABLE_MESSAGE =
  'La démo n’est pas prête pour le moment. Réessayez dans quelques minutes.';

describe('Callout', () => {
  it('renders nothing without props', () => {
    const { container } = render(<Callout />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['', '   '])('renders nothing for the message %j', (message) => {
    const { container } = render(<Callout message={message} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('announces a failure at once, as an alert with an alert icon, by default', () => {
    const { container } = render(<Callout message={FAILED_MESSAGE} />);

    const callout = screen.getByRole('alert');
    expect(callout).toHaveTextContent(FAILED_MESSAGE);
    expect(callout).toHaveClass(calloutRecipe.classNames.variants.tone.danger);
    expect(container.querySelector('path')).toHaveAttribute('d', 'M12 7.5v5.5M12 16.5h.01');
  });

  it('announces a state to wait out politely, as a status with an information icon', () => {
    const { container } = render(<Callout tone="neutral" message={UNAVAILABLE_MESSAGE} />);

    const callout = screen.getByRole('status');
    expect(callout).toHaveTextContent(UNAVAILABLE_MESSAGE);
    expect(callout).toHaveClass(calloutRecipe.classNames.variants.tone.neutral);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(container.querySelector('path')).toHaveAttribute('d', 'M12 11v5M12 7.5h.01');
  });

  it('tells a lasting fact politely, on the accent tint, with its title', () => {
    render(
      <Callout
        tone="info"
        title="Démo partagée"
        message="Les autres visiteurs voient vos changements."
      />,
    );

    const callout = screen.getByRole('status');
    expect(callout).toHaveClass(calloutRecipe.classNames.variants.tone.info);
    expect(callout).toHaveTextContent('Démo partagéeLes autres visiteurs voient vos changements.');
  });

  it.each(['', '  '])('leaves out the title %j', (title) => {
    const { container } = render(<Callout title={title} message={FAILED_MESSAGE} />);

    expect(container.querySelectorAll('p')).toHaveLength(1);
  });

  it('shows what to do next under the message', () => {
    render(
      <Callout message="Vous faites déjà partie de cet espace de travail.">
        <a href="/connexion">Aller à la connexion</a>
      </Callout>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Vous faites déjà partie de cet espace de travail.Aller à la connexion',
    );
    expect(screen.getByRole('link', { name: 'Aller à la connexion' })).toBeVisible();
  });

  it('renders nothing with an action but no message', () => {
    const { container } = render(
      <Callout>
        <a href="/connexion">Aller à la connexion</a>
      </Callout>,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing with a title but no message', () => {
    const { container } = render(<Callout title="Démo partagée" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('draws its icon as decoration', () => {
    const { container } = render(<Callout message={FAILED_MESSAGE} />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('alert')).toHaveAccessibleName('');
  });

  it('renders an unknown tone as a failure', () => {
    render(<Callout tone={'warning' as CalloutTone} message={FAILED_MESSAGE} />);

    expect(screen.getByRole('alert')).toHaveClass(calloutRecipe.classNames.variants.tone.danger);
  });

  it('adds the class it is given', () => {
    render(<Callout message={FAILED_MESSAGE} className="custom" />);

    expect(screen.getByRole('alert')).toHaveClass('custom', calloutRecipe.classNames.base);
  });
});
