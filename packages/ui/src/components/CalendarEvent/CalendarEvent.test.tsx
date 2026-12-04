import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Network } from '../../constants/networks';
import { POST_STATUSES, type PostStatus } from '../../constants/postStatuses';
import { CalendarEvent } from './CalendarEvent';
import { eventRecipe, metaRecipe } from './CalendarEvent.css';

describe('CalendarEvent', () => {
  it('renders nothing without a status', () => {
    const { container } = render(<CalendarEvent />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing for a status the design system does not draw', () => {
    const { container } = render(
      <CalendarEvent status={'pending_review' as PostStatus} time="09:30" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('writes the time and the state, the title, and names each network', () => {
    render(
      <CalendarEvent
        status="published"
        time="09:30"
        title="Coulisses de l’atelier"
        networks={['facebook', 'linkedin']}
      />,
    );

    expect(screen.getByText('09:30 · Publiée')).toBeInTheDocument();
    expect(screen.getByText('Coulisses de l’atelier')).toBeInTheDocument();
    expect(screen.getAllByRole('img').map((badge) => badge.getAttribute('aria-label'))).toEqual([
      'Facebook',
      'LinkedIn',
    ]);
  });

  it.each(POST_STATUSES)('applies the look of the "%s" status', (status) => {
    const { container } = render(<CalendarEvent status={status} time="12:00" />);

    expect(container.firstElementChild).toHaveClass(eventRecipe.classNames.variants.status[status]);
    expect(screen.getByText(/12:00/)).toHaveClass(metaRecipe.classNames.variants.status[status]);
  });

  it('leaves out unknown and repeated networks, and the missing title and time', () => {
    const { container } = render(
      <CalendarEvent status="draft" networks={['tiktok', 'instagram', 'tiktok'] as Network[]} />,
    );

    expect(screen.getAllByRole('img', { name: 'TikTok' })).toHaveLength(1);
    expect(container.firstElementChild?.children).toHaveLength(2);
    expect(container.firstElementChild?.firstElementChild).toHaveTextContent(/^Brouillon$/);
  });

  it('writes the failed state in full', () => {
    render(<CalendarEvent status="failed" time="10:00" title="Ouverture du week-end" />);

    expect(screen.getByText('10:00 · Échec')).toBeInTheDocument();
  });

  it('draws no badge row without networks', () => {
    const { container } = render(<CalendarEvent status="scheduled" title="Portrait de verrier" />);

    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstElementChild?.children).toHaveLength(2);
  });
});
