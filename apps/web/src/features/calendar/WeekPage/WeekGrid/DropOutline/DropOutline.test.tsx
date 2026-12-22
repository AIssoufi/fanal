import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DropOutline } from './DropOutline';
import { outline, size } from './DropOutline.css';

describe('DropOutline', () => {
  it('renders nothing without a target, nor over the place of origin', () => {
    const { container, rerender } = render(<DropOutline />);
    expect(container).toBeEmptyDOMElement();

    rerender(<DropOutline kind="own" top={2} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a slot at its time, without a text, hidden from screen readers', () => {
    const { container } = render(<DropOutline kind="open" top={380} />);

    expect(container.firstElementChild).toHaveStyle({ top: '380px' });
    expect(container.firstElementChild).toHaveClass(size.slot);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container).toHaveTextContent('');
  });

  it('fills a row that has passed, without the reason, which the card held says', () => {
    const { container } = render(<DropOutline kind="refused" />);

    expect(container.firstElementChild).toHaveClass(size.row);
    expect(container.firstElementChild).toHaveClass(outline.refused);
    expect(container).toHaveTextContent('');
  });
});
