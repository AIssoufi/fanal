import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { PhoneHeader } from './PhoneHeader';

/** Props of {@link PreviewSwitch}. */
interface PreviewSwitchProps {
  /** Spy on each change asked by the header. */
  onPreviewChange: (isPreviewing: boolean) => void;
}

/**
 * Header whose « Aperçu » follows what it asks, as the editor does.
 *
 * @returns The header.
 */
function PreviewSwitch({ onPreviewChange }: PreviewSwitchProps) {
  const [isPreviewing, setIsPreviewing] = useState(false);
  return (
    <PhoneHeader
      isPreviewing={isPreviewing}
      onPreviewChange={(next) => {
        onPreviewChange(next);
        setIsPreviewing(next);
      }}
    />
  );
}

describe('PhoneHeader', () => {
  it('shows « Annuler », the title and « Aperçu », as the MobileCompose mockup', async () => {
    const { container } = await renderWithRouter({ ui: <PhoneHeader /> });

    expect(screen.getByRole('link', { name: 'Annuler' })).toHaveAttribute('href', '/');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Nouvelle publication' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aperçu' })).toHaveAttribute('aria-pressed', 'false');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('asks for the preview, then for the text again', async () => {
    const user = userEvent.setup();
    const onPreviewChange = vi.fn();
    await renderWithRouter({ ui: <PreviewSwitch onPreviewChange={onPreviewChange} /> });
    const button = screen.getByRole('button', { name: 'Aperçu' });

    await user.click(button);

    expect(onPreviewChange).toHaveBeenLastCalledWith(true);
    expect(button).toHaveAttribute('aria-pressed', 'true');

    await user.click(button);

    expect(onPreviewChange).toHaveBeenLastCalledWith(false);
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('takes another title, and lets « Aperçu » be pressed without a handler', async () => {
    const user = userEvent.setup();
    await renderWithRouter({ ui: <PhoneHeader title="Modifier la publication" /> });

    await user.click(screen.getByRole('button', { name: 'Aperçu' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Modifier la publication' }),
    ).toBeInTheDocument();
  });
});
