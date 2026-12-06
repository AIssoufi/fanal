import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PostEventResponse } from '../../../../api/types';
import { findAxeViolations } from '../../../../test/axe';
import { RequestedChangesNotice } from './RequestedChangesNotice';

/** Request of changes of Camille Roux, with a comment. */
const REQUEST: PostEventResponse = {
  kind: 'changes_requested',
  member: { id: 'camille', name: 'Camille Roux' },
  at: '2026-12-04T16:42:00Z',
  comment: 'Peux-tu préciser les horaires du dimanche ?',
};

describe('RequestedChangesNotice', () => {
  it('names the admin, then quotes their comment', async () => {
    const { container } = render(<RequestedChangesNotice request={REQUEST} />);

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('Modifications demandées par Camille Roux');
    const quote = screen.getByText('Peux-tu préciser les horaires du dimanche ?');
    expect(quote.tagName).toBe('BLOCKQUOTE');
    expect(notice).toContainElement(quote);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps the lines of the comment', () => {
    render(<RequestedChangesNotice request={{ ...REQUEST, comment: ' Le prix.\nLa teinte. ' }} />);

    expect(screen.getByRole('status').querySelector('blockquote')?.textContent).toBe(
      'Le prix.\nLa teinte.',
    );
  });

  it.each([null, '', '   '])('shows the title alone without a comment %j', (comment) => {
    render(<RequestedChangesNotice request={{ ...REQUEST, comment }} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      /^Modifications demandées par Camille Roux$/u,
    );
    expect(screen.getByRole('status').querySelector('blockquote')).toBeNull();
  });

  it('names an admin who deleted their account', () => {
    render(<RequestedChangesNotice request={{ ...REQUEST, member: null }} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Modifications demandées par un administrateur',
    );
  });

  it.each([undefined, null])('renders nothing without a request %j', (request) => {
    const { container } = render(<RequestedChangesNotice request={request} />);

    expect(container).toBeEmptyDOMElement();
  });
});
