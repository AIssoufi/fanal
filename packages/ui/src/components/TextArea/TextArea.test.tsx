import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { TextArea, type TextAreaProps } from './TextArea';

const X_HINT = '43 / 280 caractères sur X';
const X_ERROR = '292 / 280 : retirez 12 caractères ou découpez le texte en fil.';

describe('TextArea', () => {
  it('renders an empty text area when its props are missing', () => {
    render(<TextArea {...({} as TextAreaProps)} />);

    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('is named by its label and takes several lines of text', async () => {
    const user = userEvent.setup();
    render(<TextArea label="Message principal" />);

    await user.tab();
    await user.keyboard(
      'Comment naît une suspension en verre soufflé ?{Enter}' +
        'Nos nouvelles suspensions arrivent jeudi.',
    );

    const textArea = screen.getByRole('textbox', { name: 'Message principal' });
    expect(textArea).toHaveFocus();
    expect(textArea).toHaveValue(
      'Comment naît une suspension en verre soufflé ?\nNos nouvelles suspensions arrivent jeudi.',
    );
  });

  it('describes the text area with its hint, then with its error', () => {
    const { rerender } = render(<TextArea label="Message principal (X)" hint={X_HINT} />);
    const textArea = screen.getByLabelText('Message principal (X)');

    expect(textArea).toHaveAccessibleDescription(X_HINT);
    expect(textArea).toBeValid();

    rerender(<TextArea label="Message principal (X)" hint={X_HINT} error={X_ERROR} />);

    expect(textArea).toHaveAccessibleDescription(X_ERROR);
    expect(textArea).toBeInvalid();
  });

  it('leaves the tab order and ignores typing when disabled', async () => {
    const user = userEvent.setup();
    render(<TextArea label="Message principal" disabled />);

    await user.tab();
    await user.type(screen.getByLabelText('Message principal'), 'Live');

    expect(screen.getByLabelText('Message principal')).not.toHaveFocus();
    expect(screen.getByLabelText('Message principal')).toHaveValue('');
  });

  it('gives its ref to the text area, for form libraries', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<TextArea label="Message principal" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('Message principal'));
  });
});
