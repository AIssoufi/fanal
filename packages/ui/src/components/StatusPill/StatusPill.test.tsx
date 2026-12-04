import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PILL_STATUS_LABELS, PILL_STATUSES, type PillStatus } from '../../constants/postStatuses';
import { StatusPill } from './StatusPill';
import { statusPillRecipe } from './StatusPill.css';

describe('StatusPill', () => {
  it('renders nothing without a status', () => {
    const { container } = render(<StatusPill />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['pending', 'À valider', 'toString', ''])(
    'renders nothing for the unknown status %j',
    (status) => {
      const { container } = render(<StatusPill status={status as PillStatus} />);

      expect(container).toBeEmptyDOMElement();
    },
  );

  it.each(PILL_STATUSES)('writes the "%s" status in full, with its look', (status) => {
    render(<StatusPill status={status} />);

    const pill = screen.getByText(PILL_STATUS_LABELS[status]);
    expect(pill).toHaveClass(statusPillRecipe.classNames.variants.status[status]);
  });

  it.each([
    ['pending_review', 'À valider'],
    ['changes_requested', 'Modifications demandées'],
  ] as const)('writes the review status "%s" as the Review mockup does', (status, label) => {
    render(<StatusPill status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('adds the class it is given', () => {
    render(<StatusPill status="draft" className="custom" />);

    expect(screen.getByText('Brouillon')).toHaveClass('custom');
  });
});
