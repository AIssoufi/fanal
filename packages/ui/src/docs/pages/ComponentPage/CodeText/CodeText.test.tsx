import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CodeText } from './CodeText';

describe('CodeText', () => {
  it('shows the code between backticks in code elements', () => {
    const { container } = render(
      <p>
        <CodeText text="Pendant le chargement : `aria-busy` et `aria-disabled`." />
      </p>,
    );

    expect(container).toHaveTextContent('Pendant le chargement : aria-busy et aria-disabled.');
    expect(
      Array.from(container.querySelectorAll('code'), ({ textContent }) => textContent),
    ).toEqual(['aria-busy', 'aria-disabled']);
  });

  it('keeps a text without code as plain words', () => {
    const { container } = render(<CodeText text="Une seule action principale par écran." />);

    expect(container.querySelector('code')).toBeNull();
    expect(container).toHaveTextContent('Une seule action principale par écran.');
  });

  it('renders nothing without text', () => {
    const { container } = render(<CodeText />);

    expect(container).toBeEmptyDOMElement();
  });
});
