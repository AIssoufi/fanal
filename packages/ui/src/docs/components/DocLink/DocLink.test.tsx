import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { SELECT_STORY } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DocLink } from './DocLink';

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Replaces the channel of Storybook, which only exists in its interface, by a spy.
 *
 * @returns The spy of the messages sent to the interface.
 */
function spyOnChannel() {
  const emit = vi.fn();
  vi.spyOn(addons, 'getChannel').mockReturnValue({ emit } as unknown as ReturnType<
    typeof addons.getChannel
  >);
  return emit;
}

describe('DocLink', () => {
  it('links the entry of the sidebar, for the whole window', () => {
    render(<DocLink title="Fondations/Couleurs">Couleurs</DocLink>);

    const link = screen.getByRole('link', { name: 'Couleurs' });
    expect(link).toHaveAttribute('href', './?path=/story/fondations-couleurs');
    expect(link).toHaveAttribute('target', '_top');
  });

  it('asks Storybook to open the entry on a plain click', async () => {
    const emit = spyOnChannel();
    const onClick = vi.fn();
    render(
      <DocLink title="Composants/Actions/Button" className="card" onClick={onClick}>
        Actions
      </DocLink>,
    );

    await userEvent.click(screen.getByRole('link', { name: 'Actions' }));

    expect(emit).toHaveBeenCalledWith(SELECT_STORY, { title: 'Composants/Actions/Button' });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link')).toHaveClass('card');
  });

  it('leaves a click for a new tab to the browser', () => {
    const emit = spyOnChannel();
    render(<DocLink title="Fondations/Couleurs">Couleurs</DocLink>);

    const isNotPrevented = fireEvent.click(screen.getByRole('link'), { metaKey: true });

    expect(isNotPrevented).toBe(true);
    expect(emit).not.toHaveBeenCalled();
  });

  it('links the first entry without a title', () => {
    render(<DocLink>Accueil</DocLink>);

    expect(screen.getByRole('link', { name: 'Accueil' })).toHaveAttribute(
      'href',
      './?path=/story/',
    );
  });
});
