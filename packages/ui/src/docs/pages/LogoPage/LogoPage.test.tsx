import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { LogoPage } from './LogoPage';

describe('LogoPage', () => {
  it('shows the mark on both backgrounds and the README of the logos', async () => {
    const { container } = render(<LogoPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Logo' })).toBeInTheDocument();
    expect(screen.getAllByRole('figure').map(({ textContent }) => textContent)).toEqual([
      'FanalSur la page',
      'FanalSur la navigation',
    ]);
    expect(screen.getByText('fanal-mark.svg')).toBeInTheDocument();
    expect(screen.getByText(/Taille minimale 24 px/)).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps the marks without a README', () => {
    render(<LogoPage readme="" />);

    expect(screen.getAllByRole('figure')).toHaveLength(2);
    expect(screen.queryByText('fanal-mark.svg')).toBeNull();
  });
});
