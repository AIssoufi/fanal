import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Network } from '../../constants/networks';
import { EVENT_STATUSES, type EventStatus } from '../../constants/postStatuses';
import { visuallyHidden } from '../../styles/visuallyHidden.css';
import { CalendarEvent } from './CalendarEvent';
import { compactTitle, eventRecipe, metaRecipe } from './CalendarEvent.css';

describe('CalendarEvent', () => {
  it('renders nothing without a status', () => {
    const { container } = render(<CalendarEvent />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['changes_requested', 'publishing', ''])(
    'renders nothing for the status "%s", which the calendar does not draw',
    (status) => {
      const { container } = render(<CalendarEvent status={status as EventStatus} time="09:30" />);

      expect(container).toBeEmptyDOMElement();
    },
  );

  it('writes « À valider » for a post that waits for its review, in full and compact', () => {
    const { rerender } = render(<CalendarEvent status="pending_review" time="09:30" />);
    expect(screen.getByText('09:30 · À valider')).toBeInTheDocument();

    rerender(<CalendarEvent status="pending_review" time="09:30" compact />);
    expect(screen.getByText('· À valider')).toHaveClass(visuallyHidden);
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

  it.each(EVENT_STATUSES)('applies the look of the "%s" status', (status) => {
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

  it('keeps the time and the title in its short form, and the state for screen readers', () => {
    const { container } = render(
      <CalendarEvent
        status="scheduled"
        time=" 12:00 "
        title="Portrait de verrier"
        networks={['linkedin']}
        compact
      />,
    );

    const event = container.firstElementChild;
    expect(event?.textContent).toBe('12:00 · ProgramméePortrait de verrier');
    expect(event).toHaveClass(eventRecipe.classNames.variants.compact.true);
    expect(screen.getByText('· Programmée')).toHaveClass(visuallyHidden);
    expect(screen.getByText('Portrait de verrier')).toHaveClass(compactTitle);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('names the state alone in its short form without a time', () => {
    render(<CalendarEvent status="failed" compact />);

    expect(screen.getByText('Échec')).toHaveClass(visuallyHidden);
  });

  it('takes its full form by default', () => {
    const { container } = render(<CalendarEvent status="draft" title="Live depuis l’atelier" />);

    expect(container.firstElementChild).toHaveClass(eventRecipe.classNames.variants.compact.false);
    expect(screen.getByText('Live depuis l’atelier')).not.toHaveClass(compactTitle);
  });

  it('draws no badge row without networks', () => {
    const { container } = render(<CalendarEvent status="scheduled" title="Portrait de verrier" />);

    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstElementChild?.children).toHaveLength(2);
  });
});
