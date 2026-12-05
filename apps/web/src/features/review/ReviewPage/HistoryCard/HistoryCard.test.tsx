import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { HistoryCard } from './HistoryCard';

describe('HistoryCard', () => {
  it('renders an empty history without props', () => {
    render(<HistoryCard />);

    expect(screen.getByRole('heading', { level: 2, name: 'Historique' })).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toEqual([]);
  });

  it('writes each event, the latest first, as the mockup', async () => {
    const { container } = render(
      <HistoryCard
        lines={[
          { who: 'Camille Roux', what: 'a validé', when: 'à l’instant' },
          { who: 'Hugo Martin', what: 'a soumis la publication', when: 'hier 17 h 42' },
          { who: 'Hugo Martin', what: 'a créé le brouillon', when: 'lundi 30 nov.' },
        ]}
      />,
    );

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Camille Roux a validé · à l’instant',
      'Hugo Martin a soumis la publication · hier 17 h 42',
      'Hugo Martin a créé le brouillon · lundi 30 nov.',
    ]);
    expect(screen.getByText('Camille Roux').tagName).toBe('STRONG');
    expect(screen.getByText('hier 17 h 42').tagName).toBe('SPAN');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves out a date that cannot be read, and keeps two events alike', () => {
    const line = { who: 'Hugo Martin', what: 'a soumis la publication', when: '' };
    render(<HistoryCard lines={[line, line]} />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Hugo Martin a soumis la publication',
      'Hugo Martin a soumis la publication',
    ]);
  });
});
