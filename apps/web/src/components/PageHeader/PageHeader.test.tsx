import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  it('renders the text above the title and the title alone', () => {
    const { container } = render(<PageHeader eyebrow="Compte" title="Mon profil" />);

    expect(screen.getByText('Compte')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument();
    expect(container.querySelector('header')?.children).toHaveLength(1);
  });

  it.each([undefined, ''])('leaves out a missing text above the title %j', (eyebrow) => {
    const { container } = render(<PageHeader eyebrow={eyebrow} title="Brouillons" />);

    expect(container.querySelectorAll('p')).toHaveLength(0);
  });

  it('shows the actions on the right of the title', () => {
    render(
      <PageHeader
        title="Mon profil"
        actions={
          <button type="submit" form="profile-information">
            Enregistrer
          </button>
        }
      />,
    );

    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeInTheDocument();
  });

  it('lets the page put the focus on its title', () => {
    const titleRef = createRef<HTMLHeadingElement>();
    render(<PageHeader title="Brouillons" titleRef={titleRef} />);

    titleRef.current?.focus();

    expect(screen.getByRole('heading', { name: 'Brouillons' })).toHaveFocus();
  });
});
