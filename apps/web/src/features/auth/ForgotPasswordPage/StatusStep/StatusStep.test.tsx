import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { StatusStep } from './StatusStep';

describe('StatusStep', () => {
  it('shows a decorative mark, the title, the text and the actions', async () => {
    const { container } = render(
      <StatusStep icon="mail" title="Vérifiez votre boîte mail" description="Un lien est parti.">
        <button type="button">Renvoyer le lien</button>
      </StatusStep>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Vérifiez votre boîte mail' }),
    ).toBeVisible();
    expect(screen.getByText('Un lien est parti.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Renvoyer le lien' })).toBeVisible();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('focuses the title when asked, and only then', () => {
    const { unmount } = render(<StatusStep title="Mot de passe modifié" />);
    expect(screen.getByRole('heading')).not.toHaveFocus();
    unmount();

    render(<StatusStep title="Mot de passe modifié" autoFocus />);

    expect(screen.getByRole('heading')).toHaveFocus();
  });

  it('leaves the mark out without an icon', () => {
    const { container } = render(<StatusStep title="Mot de passe modifié" />);

    expect(container.querySelector('svg')).toBeNull();
  });

  it('renders an empty heading without props', () => {
    render(<StatusStep />);

    expect(screen.getByRole('heading', { level: 1 })).toBeEmptyDOMElement();
  });
});
