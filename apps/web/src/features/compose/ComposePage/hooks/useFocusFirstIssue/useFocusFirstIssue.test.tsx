import { render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PublishIssues } from '../../../utils/publishing';
import { useFocusFirstIssue } from './useFocusFirstIssue';

/** Ids of the fields of the tests. */
const FIELD_IDS = {
  account_ids: 'comptes',
  body: 'texte',
  media: 'medias',
  thread: 'fil',
  scheduled_at: 'date',
} as const;

/** Renders the fields of the page: a group of chips, a text area and a date field. */
function renderFields(): void {
  render(
    <>
      <div id="comptes" role="group" aria-label="Publier sur">
        <button type="button">Facebook</button>
      </div>
      <textarea id="texte" aria-label="Contenu" />
      <button id="medias" type="button">
        Ajouter une image ou une vidéo
      </button>
      <input id="date" type="date" aria-label="Date" />
    </>,
  );
}

/**
 * Renders the hook with what a try found missing.
 *
 * @param issues What the try found missing.
 * @returns The hook, to render it again with other issues.
 */
function renderFocus(issues: PublishIssues) {
  return renderHook(
    (props: { issues: PublishIssues }) => {
      useFocusFirstIssue({ ...props, fieldIds: FIELD_IDS });
    },
    { initialProps: { issues } },
  );
}

describe('useFocusFirstIssue', () => {
  it('focuses the first control of the first field that lacks something', () => {
    renderFields();

    renderFocus({ account_ids: 'Choisissez au moins un compte.', body: 'Écrivez le texte.' });

    expect(screen.getByRole('button', { name: 'Facebook' })).toHaveFocus();
  });

  it('focuses the field itself when it is a control', () => {
    renderFields();

    renderFocus({ scheduled_at: 'Choisissez une date et une heure.', body: 'Écrivez le texte.' });

    expect(screen.getByRole('textbox', { name: 'Contenu' })).toHaveFocus();
  });

  it('focuses the media button for an image without description, after the text', () => {
    renderFields();

    renderFocus({ media: 'Décrivez chaque image.', scheduled_at: 'Choisissez une date.' });

    expect(screen.getByRole('button', { name: 'Ajouter une image ou une vidéo' })).toHaveFocus();
  });

  it('focuses again on the next try', () => {
    renderFields();
    const { rerender } = renderFocus({ body: 'Écrivez le texte.' });
    screen.getByRole('button', { name: 'Facebook' }).focus();

    rerender({ issues: { scheduled_at: 'Choisissez une date et une heure à venir.' } });

    expect(screen.getByLabelText('Date')).toHaveFocus();
  });

  it('moves nothing without an issue', () => {
    renderFields();
    screen.getByRole('button', { name: 'Facebook' }).focus();

    renderFocus({});

    expect(screen.getByRole('button', { name: 'Facebook' })).toHaveFocus();
  });

  it('moves nothing when the field is not on the page, or holds no control', () => {
    render(
      <>
        <button type="button">Facebook</button>
        <div id="comptes" role="group" aria-label="Publier sur" />
      </>,
    );
    screen.getByRole('button', { name: 'Facebook' }).focus();

    renderFocus({ account_ids: 'Choisissez au moins un compte.', scheduled_at: 'Choisissez.' });

    expect(screen.getByRole('button', { name: 'Facebook' })).toHaveFocus();
  });
});
