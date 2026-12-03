import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { IconName } from '../Icon/types';
import { Banner } from './Banner';
import { bannerRecipe } from './Banner.css';
import { BANNER_TONES } from './constants';
import type { BannerTone } from './types';

/** Message of the lost connection banner of the SystemFeedback mockup. */
const OFFLINE_MESSAGE =
  'Connexion perdue. Vos modifications restent sur cet appareil et partiront au retour du réseau.';

describe('Banner', () => {
  it('renders nothing without props', () => {
    const { container } = render(<Banner />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['', '   '])('renders nothing for the message %j', (message) => {
    const { container } = render(<Banner message={message} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('reports the state politely, as a status', () => {
    render(<Banner message={OFFLINE_MESSAGE} />);

    expect(screen.getByRole('status')).toHaveTextContent(OFFLINE_MESSAGE);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('draws its icon as decoration', () => {
    const { container } = render(<Banner message={OFFLINE_MESSAGE} icon="wifiOff" />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('leaves out an unknown icon', () => {
    const { container } = render(<Banner message={OFFLINE_MESSAGE} icon={'signal' as IconName} />);

    expect(container.querySelector('svg')).toBeNull();
  });

  it('runs its action on click, Enter and Space', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Banner message={OFFLINE_MESSAGE} actionLabel="Réessayer" onAction={onAction} />);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onAction).toHaveBeenCalledTimes(3);
  });

  it('does not throw when its action has no handler', async () => {
    const user = userEvent.setup();
    render(<Banner message={OFFLINE_MESSAGE} actionLabel="Réessayer" />);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it.each(['', '  '])('leaves out an action with the label %j', (actionLabel) => {
    render(<Banner message={OFFLINE_MESSAGE} actionLabel={actionLabel} onAction={vi.fn()} />);

    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(BANNER_TONES)('applies the "%s" tone', (tone) => {
    render(<Banner message={OFFLINE_MESSAGE} tone={tone} />);

    expect(screen.getByRole('status')).toHaveClass(bannerRecipe.classNames.variants.tone[tone]);
  });

  it.each([undefined, 'warning'])('shows the notice look for the tone %j', (tone) => {
    render(<Banner message={OFFLINE_MESSAGE} tone={tone as BannerTone} />);

    expect(screen.getByRole('status')).toHaveClass(bannerRecipe.classNames.variants.tone.notice);
  });

  it('passes the class name to the banner', () => {
    render(<Banner message={OFFLINE_MESSAGE} className="page-banner" />);

    expect(screen.getByRole('status')).toHaveClass('page-banner');
  });
});
