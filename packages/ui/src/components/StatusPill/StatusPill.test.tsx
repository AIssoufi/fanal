import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { POST_STATUS_LABELS, POST_STATUSES, type PostStatus } from '../../constants/postStatuses';
import { StatusPill } from './StatusPill';
import { statusPillRecipe } from './StatusPill.css';

describe('StatusPill', () => {
  it('renders nothing without a status', () => {
    const { container } = render(<StatusPill />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['changes_requested', 'pending_review', ''])(
    'renders nothing for the undrawn status %j',
    (status) => {
      const { container } = render(<StatusPill status={status as PostStatus} />);

      expect(container).toBeEmptyDOMElement();
    },
  );

  it.each(POST_STATUSES)('writes the "%s" status in full, with its look', (status) => {
    render(<StatusPill status={status} />);

    const pill = screen.getByText(POST_STATUS_LABELS[status]);
    expect(pill).toHaveClass(statusPillRecipe.classNames.variants.status[status]);
  });

  it('adds the class it is given', () => {
    render(<StatusPill status="draft" className="custom" />);

    expect(screen.getByText('Brouillon')).toHaveClass('custom');
  });
});
