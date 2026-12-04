import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { UploadZone } from './UploadZone';
import { zoneRecipe } from './UploadZone.css';

/** Photo of the computer of the tests. */
const PHOTO = new File(['png'], 'Le four.png', { type: 'image/png' });

/**
 * Gives the zone where files are dropped.
 *
 * @returns The zone, around its title.
 */
function zone(): HTMLElement {
  const title = screen.getByText('Déposez vos fichiers ici');
  if (!(title.parentElement instanceof HTMLElement)) {
    throw new Error('The zone is missing.');
  }
  return title.parentElement;
}

/** Parameters of {@link drag}. */
interface DragParams {
  /** Kind of drag event. */
  type: 'dragOver' | 'drop' | 'dragLeave';
  /** Types of data that the drag carries: `Files` for files of the computer. */
  types: string[];
  /** Files that the drag carries; none by default. */
  files?: File[];
}

/**
 * Fires a drag event over the zone with what the drag carries.
 *
 * @param params The kind of event, and the types and files of the drag.
 * @returns The event fired, to read whether the zone took it.
 */
function drag({ type, types, files = [] }: DragParams): Event {
  const event = createEvent[type](zone());
  Object.defineProperty(event, 'dataTransfer', { value: { types, files } });
  fireEvent(zone(), event);
  return event;
}

describe('UploadZone', () => {
  it('renders the zone of the mockup without props', async () => {
    const { container } = render(<UploadZone />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Images ou vidéos depuis votre ordinateur',
    );
    expect(screen.getByRole('button', { name: 'Parcourir les fichiers' })).toBeEnabled();
    expect(screen.getByLabelText('Parcourir les fichiers')).toHaveAttribute(
      'accept',
      'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime',
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives the files chosen in the file picker, then lets the same file be chosen again', async () => {
    const user = userEvent.setup();
    const onFiles = vi.fn();
    render(<UploadZone onFiles={onFiles} />);
    const input = screen.getByLabelText<HTMLInputElement>('Parcourir les fichiers');
    const click = vi.spyOn(input, 'click');

    await user.click(screen.getByRole('button', { name: 'Parcourir les fichiers' }));
    await user.upload(input, [PHOTO]);

    expect(click).toHaveBeenCalled();
    expect(onFiles).toHaveBeenCalledWith([PHOTO]);
    expect(input.value).toBe('');
  });

  it('tints while files hover it, then gives the files dropped', () => {
    const onFiles = vi.fn();
    render(<UploadZone onFiles={onFiles} />);

    const over = drag({ type: 'dragOver', types: ['Files'] });
    expect(over.defaultPrevented).toBe(true);
    expect(zone()).toHaveClass(zoneRecipe({ dragging: true }));

    drag({ type: 'drop', types: ['Files'], files: [PHOTO] });
    expect(onFiles).toHaveBeenCalledWith([PHOTO]);
    expect(zone()).toHaveClass(zoneRecipe({ dragging: false }));
  });

  it('ignores a drag without files, and stops tinting when it leaves', () => {
    const onFiles = vi.fn();
    render(<UploadZone onFiles={onFiles} />);

    const over = drag({ type: 'dragOver', types: ['text/plain'] });
    expect(over.defaultPrevented).toBe(false);
    expect(zone()).toHaveClass(zoneRecipe({ dragging: false }));

    drag({ type: 'dragOver', types: ['Files'] });
    drag({ type: 'dragLeave', types: ['Files'] });
    expect(zone()).toHaveClass(zoneRecipe({ dragging: false }));
    drag({ type: 'drop', types: ['Files'], files: [] });
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('waits while files are on their way', () => {
    const onFiles = vi.fn();
    render(<UploadZone busy onFiles={onFiles} />);

    expect(screen.getByRole('status')).toHaveTextContent('Envoi en cours…');
    expect(screen.getByRole('button', { name: 'Parcourir les fichiers' })).toBeDisabled();
    drag({ type: 'drop', types: ['Files'], files: [PHOTO] });
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('lists why the refused files did not join the library', () => {
    render(<UploadZone errors={['« a.pdf » refusé.', '« b.png » est vide.']} />);

    expect(screen.getByRole('alert')).toHaveTextContent('« a.pdf » refusé.« b.png » est vide.');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
