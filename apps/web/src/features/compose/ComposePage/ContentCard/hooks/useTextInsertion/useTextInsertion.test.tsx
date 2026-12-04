import { act, render, renderHook, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useTextInsertion } from './useTextInsertion';

/** Props of {@link Editor}. */
interface EditorProps {
  /** Text of the editor when it opens. */
  initialBody: string;
  /** Token that the button inserts. */
  token: string;
}

/**
 * Text area with a button that inserts a token at its cursor, as the toolbar does.
 *
 * @returns The text area and the button.
 */
function Editor({ initialBody, token }: EditorProps) {
  const [body, setBody] = useState(initialBody);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const insert = useTextInsertion({ textAreaRef, body, onBodyChange: setBody });
  return (
    <>
      <textarea
        ref={textAreaRef}
        aria-label="Contenu"
        value={body}
        onChange={(event) => {
          setBody(event.target.value);
        }}
      />
      <button
        type="button"
        onClick={() => {
          insert(token);
        }}
      >
        Insérer
      </button>
    </>
  );
}

describe('useTextInsertion', () => {
  it('inserts at the cursor, then puts the cursor after the token in the text area', () => {
    render(<Editor initialBody="Venez voir" token="✨" />);
    const textArea = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Contenu' });
    textArea.setSelectionRange(5, 5);

    act(() => {
      screen.getByRole('button', { name: 'Insérer' }).click();
    });

    expect(textArea).toHaveValue('Venez ✨ voir');
    expect(textArea).toHaveFocus();
    expect(textArea.selectionStart).toBe(7);
    expect(textArea.selectionEnd).toBe(7);
  });

  it('inserts at the end when the text area is not on the page', () => {
    const onBodyChange = vi.fn();
    const { result } = renderHook(() =>
      useTextInsertion({ textAreaRef: { current: null }, body: 'Voir', onBodyChange }),
    );

    act(() => {
      result.current('https://maisonlumen.fr');
    });

    expect(onBodyChange).toHaveBeenCalledWith('Voir https://maisonlumen.fr');
  });

  it('changes nothing for a blank token', () => {
    const onBodyChange = vi.fn();
    const { result } = renderHook(() =>
      useTextInsertion({ textAreaRef: { current: null }, body: 'Voir', onBodyChange }),
    );

    act(() => {
      result.current('  ');
    });

    expect(onBodyChange).not.toHaveBeenCalled();
  });

  it('inserts nothing visible without a way to change the text', () => {
    const { result } = renderHook(() =>
      useTextInsertion({ textAreaRef: { current: null }, body: 'Voir' }),
    );

    expect(() => {
      act(() => {
        result.current('✨');
      });
    }).not.toThrow();
  });
});
